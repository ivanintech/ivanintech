from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker, AsyncSession
from collections.abc import AsyncGenerator # Importar AsyncGenerator
import logging

from app.core.config import settings

logger = logging.getLogger(__name__) # Configurar logger

# Sin la URI en el log: llevaba usuario y contraseña de la base de datos
# directos a stdout, y stdout en Render es un log que se guarda.
logger.info("[session.py] Creando engine de base de datos")

# Crear engine ASÍNCRONO
# connect_args no aplica directamente a aiosqlite de la misma forma, 
# aiosqlite está diseñado para asyncio y no tiene el problema de check_same_thread.
async_engine = create_async_engine(
    settings.SQLALCHEMY_DATABASE_URI, # Usar la URL async directamente desde settings
    pool_pre_ping=True, 
    # echo=True # Descomentar para ver SQL generado (útil para debug)
)

# Crear async session maker
AsyncSessionLocal = async_sessionmaker(
    bind=async_engine,
    class_=AsyncSession,
    expire_on_commit=False # Configuración común para FastAPI
)

# --- CREACIÓN DE LA SESIÓN SÍNCRONA ---
# Necesaria para scripts o tareas que no son async, como el dump de datos.
SYNC_DATABASE_URL = str(settings.SQLALCHEMY_DATABASE_URI).replace("sqlite+aiosqlite", "sqlite")
# Con Postgres el engine sync necesita un driver sincrono; asyncpg solo sirve
# para async. El proyecto trae psycopg v3 (`psycopg[binary]`), no psycopg2, asi
# que el dialecto correcto es `postgresql+psycopg`.
# `check_same_thread` solo aplica a SQLite.
if "postgresql+asyncpg" in SYNC_DATABASE_URL:
    SYNC_DATABASE_URL = SYNC_DATABASE_URL.replace("postgresql+asyncpg", "postgresql+psycopg")
    # psycopg v3 tampoco acepta `ssl=require` (ni `sslmode`): espera `sslmode`
    # justamente. Como SQLALCHEMY_DATABASE_URI ya lo tradujo a `ssl`, aqui lo
    # devolvemos a `sslmode`, que es lo que entiende psycopg.
    SYNC_DATABASE_URL = SYNC_DATABASE_URL.replace("ssl=require", "sslmode=require")
    _sync_connect_args = {}
else:
    _sync_connect_args = {"check_same_thread": False}
sync_engine = create_engine(SYNC_DATABASE_URL, connect_args=_sync_connect_args)
SyncSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=sync_engine)
# --- FIN DE LA SESIÓN SÍNCRONA ---

async def get_db() -> AsyncGenerator[AsyncSession, None]:
    """FastAPI dependency to get an asynchronous database session."""
    logger.info("--- [get_db] Intentando obtener sesión DB --- ") # LOG AÑADIDO
    async with AsyncSessionLocal() as session:
        logger.info("--- [get_db] Sesión DB obtenida --- ") # LOG AÑADIDO
        try:
            # Log antes de entregar la sesión
            print(f"[get_db] Sesión creada ({type(session)}), bind: {session.bind}") 
            yield session
            logger.debug("--- [get_db] Sesión DB yielded --- ") # LOG AÑADIDO (DEBUG)
        except Exception as e:
            # Un 401/403/404 es flujo normal (p.ej. el visitante sin sesión que
            # llama a un endpoint protegido). Loguearlo como error con traceback
            # llenaba los logs de Render de ruido por cada bot que pasaba.
            status = getattr(e, "status_code", None)
            if isinstance(status, int) and status < 500:
                logger.debug(f"--- [get_db] Cerrando por respuesta {status} ---")
            else:
                logger.error(f"--- [get_db] Error durante yield de sesión: {e} ---", exc_info=True) # LOG AÑADIDO
            await session.rollback() # Hacer rollback en caso de error durante el yield
            raise # Relanzar para que FastAPI lo maneje
        finally:
            logger.debug("--- [get_db] Cerrando sesión DB --- ") # LOG AÑADIDO (DEBUG)
            # No es necesario cerrar explícitamente con el context manager `async with`
            # await session.close() <-- Esto es redundante y puede causar errores
            pass 