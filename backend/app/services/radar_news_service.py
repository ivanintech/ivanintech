"""Radar de noticias IA desde YouTube — v2 (nov-2026).

Sustituye a `aggregated_news`, muerto desde jun-2025: dependía de GNews + Event
Registry (sin key) y Gemini (suspendida), y quedó sirviendo basura de prensa local.

Diseño v2 frente a la v1:
  1. Structured Outputs (`json_schema` estricto) -> se acaba el parseo defensivo.
     Verificado: DeepSeek-V4-Flash acepta strict=true en DeepInfra.
  2. Modelo 3x más barato: DeepSeek-V4-Flash ($0.09/$0.18 por M) vs V3.1-Terminus
     ($0.27/$0.95). Coste medido: ~$0.00006 por noticia.
  3. Score calibrado con ANCLAS explícitas (técnica rubric+anchor, 2026) en vez de
     "1-5" a secas, que el modelo colapsaba a 3.
  4. Filtro previo `es_noticia`: descarta opinión pura y clickbait antes de insertar.
  5. `sort=newest` en channel-videos (changelog ScrapeCreators 27-oct-2026).

Todo por HTTP directo: NO hay ~/.hermes ni scripts locales en Render.
Contrato: (AsyncSession, User) -> nº de noticias publicadas.
"""
from __future__ import annotations

import json
import logging
import xml.etree.ElementTree as ET
from datetime import datetime, timedelta, timezone
from urllib.parse import parse_qs, urlsplit

import httpx
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.exc import IntegrityError

from app.core.config import settings
from app.db.models.news_item import NewsItem
from app.db.models.user import User

logger = logging.getLogger(__name__)

SC_BASE = "https://api.scrapecreators.com"
LLM_URL = "https://api.deepinfra.com/v1/openai/chat/completions"

# --- Parámetros del radar -----------------------------------------------------
# Canales curados: los tres originales dan el pulso técnico; el resto amplía
# cobertura (lanzamientos de modelos, open source, investigación, robótica).
CANALES = [
    "@aiexplained-official",
    "@matthew_berman",
    "@Fireship",
    "@TwoMinutePapers",
    "@bycloud",
    "@YannicKilcher",
    "@GoogleDeepMind",
]
UMBRAL_OUTLIER = 1.8      # veces la mediana del canal
MIN_VIEWS_MEDIANA = 1_000  # suelo para que un canal pequeño no dé ratios absurdos
DIAS_CANAL_DORMIDO = 30    # si su vídeo más nuevo es más viejo, no hay noticia
MAX_POR_EJECUCION = 4
MIN_QUOTES = 3
VENTANA_DIAS = 21         # 21 días: el RSS trae 15 vídeos que abarcan ~2 meses,
                          # así que una ventana de 14 dejaba fuera outliers reales.
                          # Con 21 se compensa frescura y volumen.
LLM_MODEL = "deepseek-ai/DeepSeek-V4-Flash"

# Fallos acumulados de ScrapeCreators durante la ejecución. Se vacía al empezar
# y se lee al final para distinguir "no hay novedades" de "la fuente está caída".
_SC_FALLOS: list[tuple[str, str]] = []

# Tras el primer 402 (sin créditos) no tiene sentido seguir preguntando en la
# misma ejecución: eran 7 peticiones y 7 logs idénticos por pasada. Se resetea
# al empezar cada ejecución.
_SC_AGOTADO = False

# --- Rúbrica con anclas -------------------------------------------------------
# Sin anclas el modelo devolvía casi todo 3. Con ejemplos puntuados discrimina.
RUBRICA = """Escala de relevance_rating, con anclas de referencia:
5 = lanzamiento o cambio mayor y verificable de un modelo/empresa grande
    (ej.: "OpenAI lanza GPT-6", "Google cierra Gemini a terceros").
4 = avance técnico relevante o movimiento estratégico confirmado
    (ej.: "Anthropic duplica el contexto útil", "Meta abre pesos de Llama").
3 = análisis de tendencia con datos propios o entrevista con información nueva
    (ej.: "Cómo cambia el trabajo de ingeniero en 2027").
2 = opinión, reacción o predicción personal sin hechos nuevos
    (ej.: "Por qué creo que la IA generativa está sobrevalorada").
1 = contenido menor: reacción a otro vídeo, rumores sin fuente, clickbait.
Puntúa con estas anclas. NO uses 3 por defecto: si dudas entre 3 y 4, elige
según haya o no un hecho verificable."""

SECTORES = ["Modelos", "Hardware", "Open Source", "Investigación", "Regulación",
            "Producto", "Empresa", "Robótica"]

ESQUEMA = {
    "type": "object",
    "properties": {
        "es_noticia": {
            "type": "boolean",
            "description": ("true si el vídeo aporta un hecho concreto: lanzamiento, "
                            "versión, paper, dato propio, entrevista o movimiento "
                            "confirmado. false solo si es opinión pura, reacción a otro "
                            "vídeo o clickbait sin ningún hecho nuevo."),
        },
        "title": {"type": "string", "maxLength": 120},
        "description": {"type": "string"},
        "why_matters": {"type": "string"},
        "relevance_rating": {"type": "integer", "minimum": 1, "maximum": 5},
        "sentiment": {"type": "string"},
        "sectors": {"type": "array", "items": {"type": "string", "enum": SECTORES}},
    },
    "required": ["es_noticia", "title", "description", "why_matters",
                 "relevance_rating", "sentiment", "sectors"],
    "additionalProperties": False,
}


def _key(nombre: str) -> str | None:
    """Lee la key de settings (viene del .env de Render/local)."""
    return getattr(settings, nombre, None) or None


def _num(txt) -> int:
    """'3.7K' / '1.2M' / 1234 -> int."""
    if isinstance(txt, (int, float)):
        return int(txt)
    if not txt:
        return 0
    s = str(txt).replace(",", "").strip().upper()
    try:
        for suf, mult in (("B", 1_000_000_000), ("M", 1_000_000), ("K", 1_000)):
            if s.endswith(suf):
                return int(float(s[:-1]) * mult)
        return int(float(s))
    except (ValueError, TypeError):
        return 0


def _mediana(valores: list[int]) -> int:
    v = sorted(x for x in valores if x > 0)
    if not v:
        return 0
    n = len(v)
    return v[n // 2] if n % 2 else (v[n // 2 - 1] + v[n // 2]) // 2


async def _sc_get(client: httpx.AsyncClient, path: str, params: dict) -> dict | None:
    """GET a ScrapeCreators. None si falla (nunca rompe el job).

    OJO: un None aquí NO significa "no hay noticias". Puede ser una key muerta,
    créditos agotados (402) o un 5xx. Quien llame debe distinguirlo; si no, el
    job reporta "sin outliers" cuando en realidad está caído. El estado real se
    acumula en `_SC_FALLOS` para que el punto de entrada lo pueda propagar.
    """
    global _SC_AGOTADO
    key = _key("SCRAPECREATORS_API_KEY")
    if not key:
        logger.error("Falta SCRAPECREATORS_API_KEY en la configuración")
        _SC_FALLOS.append(("sin_key", "falta SCRAPECREATORS_API_KEY"))
        return None
    if _SC_AGOTADO:
        return None
    try:
        r = await client.get(f"{SC_BASE}{path}", params=params,
                             headers={"x-api-key": key}, timeout=120.0)
        if r.status_code != 200:
            logger.warning(f"ScrapeCreators {path} -> {r.status_code}: {r.text[:160]}")
            motivo = "sin_creditos" if r.status_code in (402, 403) else f"http_{r.status_code}"
            _SC_FALLOS.append((motivo, f"{path} -> {r.status_code}"))
            if r.status_code == 402:
                _SC_AGOTADO = True
                logger.info("ScrapeCreators sin créditos: no se vuelve a llamar en esta ejecución")
            return None
        return r.json()
    except Exception as e:  # noqa: BLE001
        logger.error(f"ScrapeCreators {path} excepción: {e}")
        _SC_FALLOS.append(("excepcion", f"{path}: {e}"))
        return None


def _fecha(v: dict) -> datetime | None:
    """Fecha del vídeo como datetime con zona, o None si no se puede leer."""
    f = v.get("publishedTime") or v.get("publishedAt") or v.get("date")
    if not f:
        return None
    try:
        d = datetime.fromisoformat(str(f).replace("Z", "+00:00"))
        return d if d.tzinfo else d.replace(tzinfo=timezone.utc)
    except (ValueError, TypeError):
        return None


def _extraer_outliers(videos: list[dict], solo_recientes: bool = False) -> list[dict]:
    """Vídeos que superan UMBRAL_OUTLIER veces la mediana del canal.

    Tres filtros que evitan falsos positivos comprobados en producción:

    1. **Shorts fuera.** Tienen otra distribución de views (y duran hasta 3 min
       desde oct-2024, así que la duración no sirve para distinguirlos). Matthew
       Berman publica 12 de cada 15 como Shorts y arrastraban la mediana.
    2. **Canal dormido.** Si su vídeo más nuevo tiene más de 30 días, no hay
       noticia que sacar. Yannic Kilcher tenía 276 días: su "outlier" de 6,9x
       era un vídeo de hace casi dos años.
    3. **Mediana leave-one-out.** El vídeo evaluado no cuenta en su propia base;
       si no, en canales de pocos vídeos infla su propio umbral.

    `solo_recientes` limita el cálculo a la ventana VENTANA_DIAS.
    """
    now = datetime.now(timezone.utc)
    longs = [v for v in videos if not v.get("shorts")]

    if solo_recientes:
        corte = now - timedelta(days=VENTANA_DIAS)
        longs = [v for v in longs if (f := _fecha(v)) and f >= corte]

    if len(longs) < 5:
        return []

    fechas = [f for f in (_fecha(v) for v in longs) if f]
    if fechas and (now - max(fechas)).days > DIAS_CANAL_DORMIDO:
        logger.info(f"Canal dormido ({max(fechas).date()}), sin outliers")
        return []

    pares = [(v, _num(v.get("viewCountInt") or v.get("viewCount") or v.get("views")))
             for v in longs]
    pares = [(v, w) for v, w in pares if w > 0]
    if len(pares) < 5:
        return []

    salida = []
    for v, views_i in pares:
        peers = [w for pv, w in pares if pv is not v]
        base = max(_mediana(peers), MIN_VIEWS_MEDIANA)
        if base <= 0:
            continue
        ratio = views_i / base
        if ratio < UMBRAL_OUTLIER:
            continue
        vid = v.get("id") or v.get("videoId")
        url = v.get("url") or (f"https://www.youtube.com/watch?v={vid}" if vid else None)
        if not url:
            continue
        likes = _num(v.get("likes") or v.get("likeCount") or 0)
        salida.append({
            "url": url,
            "id": vid,
            "title": v.get("title") or "",
            "views": views_i,
            "likes": likes,
            "ratio_likes": round(100 * likes / views_i, 2) if views_i else 0.0,
            "ratio": ratio,
            "thumbnail": v.get("thumbnail"),
            "description": (v.get("description") or "")[:600],
            "date": v.get("publishedTime") or v.get("publishedAt") or v.get("date"),
        })
    return salida


def _normalizar_comentarios(raw: list[dict]) -> list[dict]:
    """Schema real: texto en `content`, autor objeto, likes en engagement.likes."""
    salida = []
    for c in raw:
        autor = c.get("author")
        nombre = (autor.get("name") if isinstance(autor, dict) else autor) or "Anónimo"
        eng = c.get("engagement") or {}
        likes = eng.get("likes") if isinstance(eng, dict) else None
        if likes is None:
            likes = c.get("likeCount") or c.get("likes") or 0
        texto = c.get("content") or c.get("text") or ""
        if texto:
            salida.append({"a": str(nombre), "t": str(texto), "likes": _num(likes)})
    return salida


async def _comentarios_via_youtube_api(client: httpx.AsyncClient, video_id: str | None,
                                       maximo: int = 100) -> list[dict] | None:
    """Comentarios por la YouTube Data API v3 (gratis, sin tarjeta).

    Cuesta 1 unidad de las 10.000 diarias por vídeo, y solo se llama para los
    candidatos (2-4 al día), nunca para todos los vídeos del canal.

    None = no hay key o la llamada falló (el llamante puede probar otra fuente).
    []   = el vídeo no tiene comentarios.
    """
    key = _key("YOUTUBE_API_KEY")
    if not key or not video_id:
        return None
    try:
        r = await client.get(
            "https://www.googleapis.com/youtube/v3/commentThreads",
            params={"part": "snippet", "videoId": video_id, "order": "relevance",
                    "maxResults": maximo, "textFormat": "plainText", "key": key},
            timeout=45.0,
        )
        if r.status_code != 200:
            logger.warning(f"YouTube API comentarios {video_id} -> {r.status_code}: {r.text[:120]}")
            return None
        items = (r.json() or {}).get("items") or []
    except Exception as e:  # noqa: BLE001
        logger.warning(f"YouTube API comentarios {video_id} excepción: {e}")
        return None

    salida = []
    for it in items:
        sn = ((it.get("snippet") or {}).get("topLevelComment") or {}).get("snippet") or {}
        texto = sn.get("textDisplay") or sn.get("textOriginal") or ""
        if not texto:
            continue
        salida.append({
            "a": str(sn.get("authorDisplayName") or "Anónimo")[:60],
            "t": str(texto)[:280],
            "likes": _num(sn.get("likeCount") or 0),
        })
    salida.sort(key=lambda c: -int(c.get("likes") or 0))
    return salida


def _quotes(comentarios: list[dict], maximo: int = 3) -> list[dict]:
    validos = [c for c in comentarios if (c.get("t") or "").strip()]
    validos.sort(key=lambda c: -int(c.get("likes") or 0))
    return [{"a": (c.get("a") or "Anónimo")[:60],
             "t": c["t"].strip()[:280],
             "likes": c.get("likes") or 0} for c in validos[:maximo]]


# --- Fuente de respaldo sin coste --------------------------------------------
# ScrapeCreators devuelve 402 cuando se agotan los créditos. El feed RSS público
# de YouTube trae los 15 vídeos recientes CON sus views y sin API key, así que
# sirve como respaldo permanente. Sin esto, el radar moría en silencio.
_NS_RSS = {
    "atom": "http://www.w3.org/2005/Atom",
    "media": "http://search.yahoo.com/mrss/",
    "yt": "http://www.youtube.com/xml/schemas/2015",
}

# @handle -> channel_id. El feed exige el ID; resolverlo por HTML falla a menudo
# (YouTube responde 302 al scraping), así que van fijados.
CHANNEL_IDS = {
    "@aiexplained-official": "UCNJ1Ymd5yFuUPtn21xtRbbw",
    "@matthew_berman": "UCawZsQWqfGSbCI5yjkdVkTA",
    "@Fireship": "UCsBjURrPoezykLs9EqgamOA",
    "@TwoMinutePapers": "UCbfYPyITQ-7l4upoX8nvctg",
    "@bycloud": "UCgfe2ooZD3VJPB6aJAnuQng",
    "@YannicKilcher": "UCZHmQk67mSJgfCCTn7xBfew",
    "@GoogleDeepMind": "UCP7jMXSY2xbc3KCAE0MHQ-A",
}


async def _videos_via_rss(client: httpx.AsyncClient, canal: str) -> list[dict] | None:
    """Vídeos recientes del canal por RSS. None = no se pudo leer.

    Distinguir None de [] importa: [] es "canal vacío" y None es "fallo".
    """
    cid = CHANNEL_IDS.get(canal)
    if not cid:
        return None
    try:
        r = await client.get(
            f"https://www.youtube.com/feeds/videos.xml?channel_id={cid}",
            headers={"User-Agent": "Mozilla/5.0"}, timeout=30.0,
        )
        if r.status_code != 200:
            logger.warning(f"RSS {canal} -> {r.status_code}")
            return None
        root = ET.fromstring(r.text)
    except Exception as e:  # noqa: BLE001
        logger.warning(f"RSS {canal} excepción: {e}")
        return None

    salida = []
    for entry in root.findall("atom:entry", _NS_RSS):
        vid = entry.findtext("yt:videoId", default="", namespaces=_NS_RSS)
        # OJO: <media:statistics> NO cuelga de <media:group>, va suelto en el
        # entry. Buscarlo bajo media:group devolvía siempre None y todos los
        # vídeos quedaban con 0 views -> 0 outliers -> "sin noticias" falso.
        stats = entry.find("media:statistics", _NS_RSS)
        if stats is None:
            stats = next((el for el in entry.iter() if el.tag.endswith("}statistics")), None)
        views = _num(stats.get("views")) if stats is not None else 0

        # Likes: <media:starRating count="12146">. También va suelto en el entry.
        # Estaban ahí desde siempre y no se leían: es señal gratis (ratio
        # likes/views) para separar un vídeo que engancha de uno inflado.
        stars = entry.find("media:starRating", _NS_RSS)
        if stars is None:
            stars = next((el for el in entry.iter() if el.tag.endswith("}starRating")), None)
        likes = _num(stars.get("count")) if stars is not None else 0

        thumb = None
        desc = ""
        grupo = entry.find("media:group", _NS_RSS)
        if grupo is not None:
            th = grupo.find("media:thumbnail", _NS_RSS)
            if th is not None:
                thumb = th.get("url")
            # La descripción SÍ viene en el RSS y el LLM la usaba vacía.
            desc = (grupo.findtext("media:description", default="", namespaces=_NS_RSS) or "")

        # Shorts: el feed los marca con /shorts/ en el href, mucho más fiable que
        # adivinar por duración (desde oct-2024 duran hasta 3 min). Importa:
        # Matthew Berman tiene 12 de 15 entradas como Shorts y contaminaban la
        # mediana del canal con una distribución de views distinta.
        href = ""
        for link in entry.findall("atom:link", _NS_RSS):
            if link.get("rel") == "alternate":
                href = link.get("href") or ""
                break

        salida.append({
            "id": vid,
            "url": f"https://www.youtube.com/watch?v={vid}" if vid else None,
            "title": (entry.findtext("atom:title", default="", namespaces=_NS_RSS) or "")[:120],
            "views": views,
            "viewCountInt": views,
            "likes": likes,
            "shorts": "/shorts/" in href,
            "thumbnail": thumb,
            "date": entry.findtext("atom:published", default="", namespaces=_NS_RSS),
            "description": desc[:600],
        })
    return salida


async def _analizar(canal: str, titulo: str, views: int, ratio: float,
                    comentarios: list[dict], descripcion: str,
                    likes: int = 0, ratio_likes: float = 0.0) -> dict | None:
    """Un solo paso LLM con salida estructurada garantizada."""
    key = _key("DEEPINFRA_API_KEY")
    if not key:
        logger.error("Falta DEEPINFRA_API_KEY en la configuración")
        return None

    top = "\n".join(f"- ({c['likes']} likes) {c['t'][:200]}"
                    for c in comentarios[:8])
    prompt = f"""Analiza este vídeo de YouTube y decide si merece ser noticia.

CANAL: {canal}
TÍTULO: {titulo}
VIEWS: {views:,} ({ratio:.1f}x la media del canal)
LIKES: {likes:,} ({ratio_likes:.1f}% de las views)
DESCRIPCIÓN: {descripcion[:1200] or '(vacía)'}

COMENTARIOS MÁS VOTADOS:
{top or '(sin comentarios)'}

{RUBRICA}

REGLAS:
- El titular habla del TEMA (modelo, empresa, hecho), NUNCA del canal ni de sus views.
  "AI Explained bate récords" es incorrecto.
- No inventes cifras ni nombres que no aparezcan arriba.
- es_noticia = false SOLO si no hay ningún hecho nuevo (opinión, reacción a otro
  vídeo, clickbait). Un análisis con datos propios o una entrevista SÍ es noticia,
  aunque el tema sea un rumor: en ese caso puntúa bajo (1-2) pero publícalo.
- Si sospechas que el hecho no es verificable, dilo en description y baja el score."""

    body = {
        "model": LLM_MODEL,
        "messages": [
            {"role": "system", "content":
             "Eres editor de una web técnica sobre IA en español. No inventas datos. "
             "Escribes para lectores que ya saben lo básico."},
            {"role": "user", "content": prompt},
        ],
        "max_tokens": 900,
        "temperature": 0.3,
        "response_format": {
            "type": "json_schema",
            "json_schema": {"name": "noticia", "strict": True, "schema": ESQUEMA},
        },
    }
    try:
        async with httpx.AsyncClient(timeout=120.0) as client:
            r = await client.post(LLM_URL,
                                  headers={"Authorization": f"Bearer {key}"},
                                  json=body)
        r.raise_for_status()
        cuerpo = r.json()
        datos = json.loads(cuerpo["choices"][0]["message"]["content"])
        coste = (cuerpo.get("usage") or {}).get("estimated_cost") or 0
        logger.info(f"LLM ok (${coste:.6f})")
        return datos
    except Exception as e:  # noqa: BLE001
        logger.error(f"LLM error: {e}")
        return None


def _normalizar_url(url: str) -> str:
    """URL canónica, para comparar duplicados y guardar una sola forma.

    El mismo vídeo llega como youtube.com/watch?v=X, youtu.be/X o con ?t=123
    según el canal. Comparando la cadena tal cual, _existe no reconocía lo ya
    publicado y entraba como noticia nueva: así es como el radar publicaba
    "duplicados" que en realidad eran variantes de una URL existente.
    """
    raw = str(url).strip()
    try:
        p = urlsplit(raw)
    except Exception:  # noqa: BLE001
        return raw

    host = (p.netloc or "").lower()
    if host.startswith("www."):
        host = host[4:]

    video_id = ""
    if host in ("youtube.com", "m.youtube.com"):
        video_id = parse_qs(p.query).get("v", [""])[0]
    elif host == "youtu.be":
        video_id = p.path.lstrip("/").split("/")[0]
    if video_id:
        return f"https://www.youtube.com/watch?v={video_id}"

    if host.startswith("m."):
        host = host[2:]
    return f"https://{host}{p.path.rstrip('/')}"


async def _existe(db: AsyncSession, url: str) -> bool:
    # Se compara contra la forma original y la canónica: las filas antiguas se
    # guardaron sin normalizar y dejarlas fuera reintroduce los duplicados.
    canon = _normalizar_url(url)
    candidatos = {url, canon}
    r = await db.execute(
        select(NewsItem.id).where(NewsItem.url.in_(list(candidatos))).limit(1)
    )
    return r.scalar_one_or_none() is not None


async def fetch_and_store_news(db: AsyncSession, user: User, dry_run: bool = False):
    """Punto de entrada del job: busca outliers nuevos y los publica.

    Devuelve un dict con el resultado REAL, no solo el número de publicadas:
        {"publicadas": int, "candidatos": int, "canales_ok": int,
         "canales_fallidos": int, "motivo": str | None}
    `motivo` != None significa que la fuente falló y el 0 NO es "sin novedades".

    `dry_run=True` recorre todo (RSS, outliers, comentarios y LLM) pero no
    escribe en la base: devuelve en `publicaria` lo que habría publicado. Sirve
    para validar cambios del radar contra los canales reales sin ensuciar la web.
    """
    corte = datetime.now(timezone.utc) - timedelta(days=VENTANA_DIAS)
    candidatos: list[dict] = []
    global _SC_AGOTADO
    _SC_AGOTADO = False
    _SC_FALLOS.clear()
    canales_ok = 0
    canales_fallidos = 0

    async with httpx.AsyncClient() as client:
        for canal in CANALES:
            # channel-videos NO acepta cache_max_age: solo handle/channelId/sort.
            d = await _sc_get(client, "/v1/youtube/channel-videos",
                              {"handle": canal.lstrip("@"), "sort": "newest"})
            videos = (d.get("videos") or d.get("items") or []) if d else []

            # Respaldo gratuito: si ScrapeCreators no devuelve nada (típicamente
            # 402 sin créditos), se lee el RSS público. Así el radar sigue vivo
            # sin pagar y el fallo de la API deja de ser un punto único.
            if not videos:
                rss = await _videos_via_rss(client, canal)
                if rss:
                    videos = rss
                    logger.info(f"Radar {canal}: {len(rss)} vídeos vía RSS (respaldo gratis)")
                elif rss is None and d is None:
                    logger.warning(f"Radar: {canal} ILEGIBLE (ni API ni RSS)")
                    canales_fallidos += 1
                    continue

            if not videos:
                logger.warning(f"Radar: {canal} sin vídeos")
                canales_fallidos += 1
                continue

            canales_ok += 1
            # La mediana se calcula sobre los 15 vídeos del RSS (referencia
            # estable del canal); la ventana temporal se aplica al publicar.
            outs = _extraer_outliers(videos)
            logger.info(f"Radar {canal}: {len(videos)} vídeos, {len(outs)} outliers")
            for o in outs:
                o["canal"] = canal
                candidatos.append(o)

    # Filtrar por antigüedad ANTES de recortar. Al revés (recortar y luego
    # filtrar) los outliers viejos con ratio enorme tapan a los frescos: hoy
    # los 4 primeros eran de septiembre y noviembre-11, así que el radar
    # publicaba 0 noticias teniendo candidatos válidos. Se ordena por ratio
    # solo entre los que están dentro de la ventana.
    frescos = []
    for c in candidatos:
        f = _fecha(c)
        if f is None or f >= corte:
            frescos.append(c)
        else:
            logger.info(f"Candidato fuera de ventana ({str(c.get('date'))[:10]}): "
                        f"{c['title'][:50]}")
    candidatos = sorted(frescos, key=lambda c: -c["ratio"])[:MAX_POR_EJECUCION]
    logger.info(f"Radar: {len(candidatos)} candidatos recientes de {len(frescos)} en ventana")

    publicadas = 0
    publicaria: list[str] = []
    async with httpx.AsyncClient() as client:
        for c in candidatos:
            url = str(c["url"])
            try:
                if await _existe(db, url):
                    logger.info(f"Ya existe, se omite: {url}")
                    continue

                # Comentarios: primero la API oficial de YouTube (gratis, 1
                # unidad), luego ScrapeCreators si aún quedan créditos, y si no
                # hay nada se sigue sin ellos (el título y la descripción del
                # RSS bastan para no perder la noticia).
                comentarios = await _comentarios_via_youtube_api(client, c.get("id"))
                if comentarios is None:
                    comentarios = []
                if not comentarios and _key("SCRAPECREATORS_API_KEY"):
                    cm = await _sc_get(client, "/v1/youtube/video/comments",
                                       {"url": url, "order": "top"})
                    comentarios = _normalizar_comentarios((cm or {}).get("comments") or [])
                # Los comentarios enriquecen el análisis, pero dependen de
                # ScrapeCreators. Sin créditos esto descartaba el 100% de las
                # noticias; ahora se degrada al título, que el RSS ya trae.
                if len(comentarios) < MIN_QUOTES:
                    logger.info(f"Pocos comentarios ({len(comentarios)}), se enriquece con el título: {url}")

                datos = await _analizar(c["canal"], c["title"], c["views"],
                                        c["ratio"], comentarios, c["description"],
                                        c.get("likes", 0), c.get("ratio_likes", 0.0))
                if not datos or not datos.get("title"):
                    logger.warning(f"LLM sin datos válidos para {url}")
                    continue
                if not datos.get("es_noticia"):
                    logger.info(f"No es noticia, se descarta: {datos.get('title', '')[:60]}")
                    continue

                thumb = c.get("thumbnail")
                if not thumb and c.get("id"):
                    thumb = f"https://i.ytimg.com/vi/{c['id']}/hq720.jpg"

                pub = datetime.now(timezone.utc)
                if c.get("date"):
                    try:
                        pub = datetime.fromisoformat(str(c["date"]).replace("Z", "+00:00"))
                    except Exception:  # noqa: BLE001
                        pub = datetime.now(timezone.utc)

                # Se inserta con el modelo ORM directo: NewsItemCreate convierte
                # url/imageUrl a HttpUrl, que aiosqlite no sabe bindear.
                if dry_run:
                    publicaria.append(datos["title"][:120])
                    logger.info(f"[dry-run] Publicaría ({c['ratio']:.1f}x, "
                                f"{datos.get('relevance_rating')}): {datos['title'][:70]}")
                    continue

                db.add(NewsItem(
                    title=datos["title"][:200],
                    # Canónica: así el siguiente pase la reconoce como existente
                    # aunque la fuente la sirva con otra variante.
                    url=_normalizar_url(url),
                    sourceName=c["canal"],
                    description=datos.get("description"),
                    imageUrl=thumb,
                    publishedAt=pub,
                    sectors=json.dumps(datos.get("sectors") or [], ensure_ascii=False),
                    is_community=False,
                    relevance_rating=float(datos.get("relevance_rating") or 3),
                    audience_quotes=json.dumps(_quotes(comentarios), ensure_ascii=False),
                ))
                await db.commit()
                publicadas += 1
                logger.info(f"Publicada ({c['ratio']:.1f}x, "
                            f"{datos.get('relevance_rating')}): {datos['title'][:70]}")

            except IntegrityError:
                await db.rollback()
                logger.info(f"URL duplicada, se omite: {url}")
            except Exception as e:  # noqa: BLE001
                await db.rollback()
                logger.error(f"Error con {url}: {e}", exc_info=True)

    logger.info(f"Radar completado: {publicadas} noticias publicadas")

    # Diagnóstico: distinguir "no hay nada bueno" de "no pudimos mirar".
    motivo = None
    if canales_ok == 0 and canales_fallidos > 0:
        razones = sorted({m for m, _ in _SC_FALLOS}) or ["desconocido"]
        motivo = f"todos los canales fallaron ({', '.join(razones)})"
    elif canales_fallidos > 0:
        motivo = f"{canales_fallidos}/{len(CANALES)} canales fallaron"

    return {
        "publicadas": publicadas,
        "publicaria": publicaria,
        "dry_run": dry_run,
        "candidatos": len(candidatos),
        "canales_ok": canales_ok,
        "canales_fallidos": canales_fallidos,
        "detalle_fallos": [d for _, d in _SC_FALLOS][:5],
        "motivo": motivo,
    }
