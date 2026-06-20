from fastapi import APIRouter

from app.config import get_settings
from app.database import engine
from app.schemas import HealthResponse
from sqlalchemy import text

router = APIRouter(tags=["Health"])
settings = get_settings()


@router.get("/health", response_model=HealthResponse)
def health_check() -> HealthResponse:
    return HealthResponse(
        status="healthy",
        version=settings.app_version,
        environment=settings.environment,
    )


@router.get("/health/ready", response_model=HealthResponse)
def readiness_check() -> HealthResponse:
    with engine.connect() as connection:
        connection.execute(text("SELECT 1"))
    return HealthResponse(
        status="ready",
        version=settings.app_version,
        environment=settings.environment,
    )
