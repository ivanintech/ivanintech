import os
import sys
from pathlib import Path
import traceback
from datetime import datetime, timezone, timedelta

# Add project root to PYTHONPATH
root_dir = Path(__file__).resolve().parent.parent
sys.path.append(str(root_dir))

import sentry_sdk
from fastapi import FastAPI, Depends, APIRouter
from fastapi.responses import JSONResponse
from fastapi.routing import APIRoute
from starlette.routing import Mount
from starlette.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from apscheduler.schedulers.asyncio import AsyncIOScheduler
from apscheduler.jobstores.sqlalchemy import SQLAlchemyJobStore
import logging
import asyncio

# --- Project Imports ---
from app.api.main import api_router
from app.core.config import settings
from app.db.session import AsyncSessionLocal
from app.db import seed_db, base  # noqa: F401
from app.db.models.user import User
# Radar de outliers de YouTube sustituye al agregador RSS/GNews (Gemini suspendida).
from app.services.radar_news_service import fetch_and_store_news
from app.core.ratelimit import limiter
from slowapi.errors import RateLimitExceeded
from app.services.blog_automation_service import (
    run_blog_draft_generation as blog_draft_generation_job,
)
from app import crud

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


class _FiltroHealth(logging.Filter):
    """Tira las líneas de acceso de uvicorn para /health.

    El middleware ya las silencia, pero uvicorn escribe su propia línea
    `INFO: 10.x.x.x - "GET /api/v1/health HTTP/1.1" 200 OK`. Sin este filtro
    el ping anti-sleep seguía inundando los logs de Render.
    """

    def filter(self, record: logging.LogRecord) -> bool:
        try:
            msg = record.getMessage()
        except Exception:
            return True
        return "/health" not in msg


logging.getLogger("uvicorn.access").addFilter(_FiltroHealth())


# --- FastAPI Lifespan ---
@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Handles startup and shutdown events for the application.
    """
    logger.info("--- Application Starting Up ---")
    
    # --- Setup Scheduler ---
    # El JobStore necesita una URL SINCRONA. psycopg v3 no acepta `ssl=require`
    # (solo asyncpg); espera `sslmode=require`. Si no se traduce, APScheduler
    # revienta al arrancar y el deploy muere en bucle.
    db_uri_str = str(settings.SQLALCHEMY_DATABASE_URI)
    if "postgresql" in db_uri_str:
        sync_db_url = (
            db_uri_str
            .replace("postgresql+asyncpg", "postgresql+psycopg")
            .replace("ssl=require", "sslmode=require")
        )
    else:
        sync_db_url = db_uri_str.replace("sqlite+aiosqlite", "sqlite")
        
    logger.info(f"Using sync DB URL for APScheduler JobStore: {sync_db_url}")
    
    # JobStore EN MEMORIA a propósito. Con SQLAlchemyJobStore el `next_run_time`
    # se persiste en Postgres y `replace_existing=True` NO lo sobrescribe: cada
    # deploy restauraba el horario guardado y reiniciaba el contador de 6h, así
    # que el radar nunca llegaba a ejecutarse si se desplegaba antes (pasó con
    # 4 deploys seguidos el 2026-11-11). Además dejaba jobs zombi de versiones
    # anteriores (`run_fetch_news_job`, `run_blog_draft_job`) apuntando a
    # funciones ya renombradas. Ninguno de estos jobs necesita sobrevivir a un
    # reinicio: son idempotentes y se reprograman solos en el lifespan.
    # Interruptor para desarrollo: el backend local apunta a la MISMA base de
    # datos que producción (Neon), así que arrancarlo disparaba el radar real,
    # con sus llamadas a ScrapeCreators/YouTube y riesgo de publicar noticias.
    # En Render la variable no existe, así que el comportamiento es idéntico.
    jobs_on = os.getenv("DISABLE_BACKGROUND_JOBS") != "1"

    scheduler = AsyncIOScheduler()
    # El job corre a los 20 s del arranque y luego cada 6 h.
    scheduler.add_job(
        run_fetch_news_job,
        "interval",
        hours=6,
        id="fetch_news_job",
        replace_existing=True,
        next_run_time=datetime.now(timezone.utc) + timedelta(seconds=20),
        misfire_grace_time=3600,   # si Render durmió, ejecutar igual (1h de margen)
        coalesce=True,             # si se acumularon varias, ejecutar solo una
        max_instances=1,
    )
    # El job de generacion de borradores desde noticias esta DESACTIVADO a proposito:
    # cogia noticias de IA de medios externos, les pedia un articulo a Gemini y lo
    # publicaba en el blog como si fuera actividad propia, ademas de guardar la URL
    # del medio en `linkedin_post_url`. El blog solo debe mostrar los posts de
    # LinkedIn del autor. No volver a activar sin cambiar el origen de los datos.
    # scheduler.add_job(
    #     run_blog_draft_job,
    #     "interval",
    #     days=1,
    #     id="run_blog_draft_generation_job",
    #     replace_existing=True,
    #     next_run_time=datetime.now(timezone.utc) + timedelta(seconds=30), # Delay start
    # )

    if jobs_on:
        scheduler.start()
        logger.info("APScheduler started with background jobs.")
    else:
        logger.info("[dev] DISABLE_BACKGROUND_JOBS=1: radar y jobs desactivados.")

    # --- Database Seeding ---
    # Sembrar recorre TODAS las tablas y compara en memoria contra
    # initial_data.py (334 KB): en cada arranque son segundos que el servidor
    # pasa sin atender a nadie. Render apaga la instancia cuando no hay trafico,
    # asi que eso se paga en la primera visita del dia.
    #
    # Ahora: si la base ya tiene datos, se siembra EN SEGUNDO PLANO y el
    # servidor empieza a responder de inmediato; el seed solo anade lo que falte
    # y la base ya estaba bien. Si la base esta vacia (primer arranque), si se
    # hace antes de servir, porque si no las primeras peticiones verian 404.
    logger.info("Checking and seeding database with initial data...")

    async def _sembrar() -> None:
        async with AsyncSessionLocal() as db:
            try:
                if settings.RUN_DB_RESET_ON_STARTUP:
                    await seed_db.clean_database(db)
                await seed_db.seed_data(db)
                logger.info("Database seeding process completed.")
            except Exception as e:
                logger.error(f"Error during database seed: {e}", exc_info=True)

    async def _base_poblada() -> bool:
        try:
            async with AsyncSessionLocal() as db:
                total = await db.scalar(select(func.count()).select_from(User))
            return bool(total)
        except Exception as e:
            # Si no se puede comprobar, se asume vacia y se siembra de forma
            # bloqueante: mejor arrancar lento que arrancar sin datos.
            logger.warning(f"[seed] no se pudo comprobar si la base tiene datos: {e}")
            return False

    if settings.RUN_DB_RESET_ON_STARTUP:
        logger.warning("--- RUN_DB_RESET_ON_STARTUP is TRUE: Cleaning database before seeding. ---")
        await _sembrar()
    elif await _base_poblada():
        asyncio.create_task(_sembrar())
        logger.info("[seed] base ya poblada: sincronizacion en segundo plano, el arranque no espera.")
    else:
        logger.info("[seed] base vacia: sembrando antes de servir.")
        await _sembrar()

    # --- Initial Background Tasks ---
    if jobs_on:
        logger.info("Scheduling non-critical background tasks...")
        asyncio.create_task(load_initial_data_background())

    yield

    logger.info("--- Application Shutting Down ---")
    if jobs_on:
        scheduler.shutdown(wait=True)
    logger.info("APScheduler shut down gracefully.")


# --- Custom Unique ID Function for OpenAPI ---
def custom_generate_unique_id(route: APIRoute) -> str:
    tag = route.tags[0] if route.tags else "default"
    return f"{tag}-{route.name}"


# --- Sentry Initialization ---
if settings.SENTRY_DSN and settings.ENVIRONMENT != "local":
    sentry_sdk.init(dsn=str(settings.SENTRY_DSN), enable_tracing=True)


# --- FastAPI App Instantiation ---
app = FastAPI(
    title=settings.PROJECT_NAME,
    openapi_url=f"{settings.API_V1_STR}/openapi.json",
    generate_unique_id_function=custom_generate_unique_id,
    lifespan=lifespan
)

# Rate limiting: el login no tenía ningún freno (fuerza bruta ilimitada).
# Se registra el limitador en el estado de la app y un handler propio que
# devuelve 429 en JSON en vez de dejar subir la excepción sin manejar.
app.state.limiter = limiter


@app.exception_handler(RateLimitExceeded)
async def _limite_excedido(request, exc: RateLimitExceeded):
    return JSONResponse(
        status_code=429,
        content={"detail": "Demasiadas peticiones. Espera un minuto e inténtalo de nuevo."},
    )


# --- Middlewares ---
# Rutas que NO se loguean: el ping anti-sleep las llama cada pocos minutos y
# generaba ~8 lineas/minuto de ruido. Eso enterraba los 3 mensajes utiles del
# scheduler por deploy, y fue justo lo que dejo invisible el fallo del radar.
RUTAS_SILENCIOSAS = {"/api/v1/health", "/health", "/api/v1/utils/health-check/"}


@app.middleware("http")
async def log_requests(request, call_next):
    silenciosa = request.url.path in RUTAS_SILENCIOSAS
    if not silenciosa:
        logger.info(f"***** Petición Recibida: {request.method} {request.url.path} *****")
    response = await call_next(request)
    if not silenciosa:
        logger.info(f"***** Petición Procesada: {request.method} {request.url.path} - Status: {response.status_code} *****")
    return response

effective_cors_origins = [
    "http://localhost:3000",
    "http://localhost:3001",
    "http://localhost:8000",
    "https://ivanintech-frontend.onrender.com",
    "https://ivanintech.com",
    "https://www.ivanintech.com",
]
logger.info(f"[CORS Setup] Effective origins: {effective_cors_origins}")

app.add_middleware(
    CORSMiddleware,
    allow_origins=effective_cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# --- API Routers ---
app.include_router(api_router, prefix=settings.API_V1_STR)


# --- Root Endpoint ---
@app.get("/")
async def root():
    return {"message": f"Welcome to {settings.PROJECT_NAME}"}


# --- Async Helper Functions for Scheduler ---
async def run_fetch_news_job():
    """Helper function to create a DB session for the news fetching job."""
    logger.info("--- [JOB] Running scheduled news fetching job... ---")
    async with AsyncSessionLocal() as session:
        try:
            superuser = await crud.user.get_by_email(db=session, email=settings.FIRST_SUPERUSER)
            if superuser:
                r = await fetch_and_store_news(db=session, user=superuser)
                # El servicio devuelve un dict con el diagnóstico real. Antes se
                # descartaba y un fallo de la fuente (402 sin créditos, canal
                # ilegible) quedaba indistinguible de "no había noticias".
                if isinstance(r, dict):
                    logger.info(
                        f"[JOB] Radar: {r.get('publicadas', 0)} publicadas, "
                        f"{r.get('candidatos', 0)} candidatos, "
                        f"{r.get('canales_ok', 0)} canales ok / "
                        f"{r.get('canales_fallidos', 0)} fallidos"
                    )
                    if r.get("motivo"):
                        logger.error(f"[JOB] RADAR CON FALLO: {r['motivo']} | {r.get('detalle_fallos')}")
                else:
                    logger.warning(f"[JOB] Radar devolvió un tipo inesperado: {type(r)} -> {r}")
            else:
                logger.error("[JOB] Could not fetch news: Superuser not found.")
        except Exception as e:
            logger.error(f"[JOB] Error during scheduled news fetch: {e}", exc_info=True)

async def run_blog_draft_job():
    """Helper function to create a DB session for the blog draft generation job."""
    logger.info("--- [JOB] Running scheduled blog draft generation job... ---")
    async with AsyncSessionLocal() as session:
        try:
            await blog_draft_generation_job(db=session)
        except Exception as e:
            logger.error(f"[JOB] Error during scheduled blog draft generation: {e}", exc_info=True)

async def load_initial_data_background():
    """
    A background task to run non-critical startup operations
    like fetching news without blocking the main application.
    """
    logger.info("Scheduling non-critical background tasks...")
    # Give the application a moment to fully initialize
    await asyncio.sleep(10)
    
    async with AsyncSessionLocal() as session:
        try:
            logger.info("Executing one-time background task: fetch_and_store_news...")
            
            # Get the first superuser to associate news with
            superuser = await crud.user.get_by_email(db=session, email=settings.FIRST_SUPERUSER)
            if not superuser:
                logger.error("Could not fetch news: Superuser not found in the database.")
                return

            await fetch_and_store_news(db=session, user=superuser)
            
        except Exception as e:
            logger.error(f"Error during initial background news fetch: {e}")
            traceback.print_exc()

# --- Main Entry Point ---
if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=True)
