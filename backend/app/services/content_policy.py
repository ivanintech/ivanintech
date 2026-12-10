"""Politica editorial del contenido que entra en el sitio.

POR QUE EXISTE
Las restricciones del proyecto (nada de crypto, videojuegos, deporte, politica
ni publirreportajes) vivian solo en la cabeza y en el prompt. En la practica
entraron 23 noticias fuera de tema de 336, y el sitio es la carta de
presentacion de un ingeniero: una ficha de "XRP Nears $3" resta credibilidad
justo donde mas importa.

Este filtro corta ANTES de llamar al modelo, asi que ademas ahorra coste: no
gastamos una llamada en algo que se va a descartar. El prompt sigue teniendo su
propia comprobacion (is_allowed_topic) porque las palabras clave no entienden
matices y el modelo si.
"""

import re

# Cada patron es deliberadamente estrecho: preferimos dejar pasar una noticia
# dudosa a bloquear una legitima de IA. Una palabra suelta como "token" o
# "mining" (mineria de datos) marcaria en falso.
TEMAS_VETADOS: dict[str, str] = {
    "criptomonedas": (
        r"\b(bitcoin|ethereum|xrp|solana|dogecoin|binance|coinbase|blockchain|"
        r"nft|defi|stablecoin|altcoin|mining blitz|token sale|airdrop|"
        r"criptomoneda|criptomonedas)\b"
    ),
    "videojuegos": (
        r"\b(nintendo|playstation|xbox|steam deck|game pass|fortnite|esports|"
        r"e-sports|speedrun|consola|videojuego|videojuegos)\b"
    ),
    "deporte": (
        r"\b(nfl|nba|mlb|nhl|laliga|champions league|premier league|"
        r"touchdown|quarterback|futbolista|baloncesto|olimpiadas)\b"
    ),
    "politica_partidista": (
        r"\b(trump|biden|harris|desantis|congress|senate|congreso de los "
        r"diputados|elecciones generales|trade truce|tariff|arancel|"
        r"g7 leaders|g20 leaders)\b"
    ),
    "publirreportaje": (
        r"\b(sponsored post|sponsored content|press release|comunicado de "
        r"prensa|publirreportaje|paid post|advertorial)\b"
    ),
}

_COMPILADOS = {tema: re.compile(pat, re.IGNORECASE) for tema, pat in TEMAS_VETADOS.items()}


def tema_vetado(*textos: str | None) -> str | None:
    """Devuelve el nombre del tema vetado detectado, o None si pasa el filtro.

    Se le pasan titulo y descripcion juntos: a veces el titular es neutro y el
    contexto delata el tema.
    """
    blob = " ".join(t for t in textos if t)
    if not blob.strip():
        return None
    for tema, patron in _COMPILADOS.items():
        if patron.search(blob):
            return tema
    return None
