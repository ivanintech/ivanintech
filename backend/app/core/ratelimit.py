"""Limitador de peticiones compartido por las rutas sensibles.

Hoy solo se usa en el login. Sin esto, la contraseña se podía probar por fuerza
bruta sin freno: los seeds del proyecto crean usuarios con contraseñas
conocidas (``default_password``) y los emails son públicos, así que un ataque
de diccionario tenía todas las papeletas.

Nota de despliegue: el contador vive en memoria de cada worker. Con
``gunicorn -w 4`` el límite efectivo es 4x (20/min en vez de 5/min). Sigue
frenando la fuerza bruta; para un límite exacto haría falta un backend
compartido (Redis), que no compensa para este tamaño.
"""

from slowapi import Limiter
from slowapi.util import get_remote_address

limiter = Limiter(key_func=get_remote_address)
