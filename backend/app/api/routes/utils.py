from fastapi import APIRouter, Depends
from pydantic.networks import EmailStr

from app.api.deps import get_current_active_superuser
from app.schemas import Message
from app.utils import generate_test_email, send_email

router = APIRouter(prefix="/utils", tags=["utils"])


@router.post(
    "/test-email/",
    dependencies=[Depends(get_current_active_superuser)],
    status_code=201,
)
def test_email(email_to: EmailStr) -> Message:
    """
    Test emails.
    """
    email_data = generate_test_email(email_to=email_to)
    send_email(
        email_to=email_to,
        subject=email_data.subject,
        html_content=email_data.html_content,
    )
    return Message(message="Test email sent")


@router.get("/health-check/")
def health_check() -> bool:
    return True


@router.get(
    "/config-check/",
    dependencies=[Depends(get_current_active_superuser)],
)
def config_check() -> dict:
    """Qué integraciones externas están configuradas (solo presencia, nunca valores).

    Sirve para saber desde fuera si una variable llegó al entorno de despliegue
    sin abrir el dashboard: el radar degrada en silencio si le falta una key, y
    así el fallo se ve en un segundo en vez de descubrirlo por el contenido.
    """
    from app.core.config import settings

    def hay(nombre: str) -> bool:
        return bool((getattr(settings, nombre, None) or "").strip())

    return {
        "env": settings.ENVIRONMENT,
        "youtube_api_key": hay("YOUTUBE_API_KEY"),
        "scrapecreators_api_key": hay("SCRAPECREATORS_API_KEY"),
        "gemini_api_key": hay("GEMINI_API_KEY"),
        "deepinfra_api_key": hay("DEEPINFRA_API_KEY"),
        "database": "postgres" if "postgres" in str(settings.SQLALCHEMY_DATABASE_URI) else "other",
    }
