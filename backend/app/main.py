import logging

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

from sqlalchemy import inspect, text

from app.ai.categorizer import CategorizationService
from app.api.routes import ai, auth, dashboard, health, merchant_rules, onboarding, profile, statements, transactions
from app.config import get_settings
from app.database import Base, SessionLocal, engine
from app.logging_config import setup_logging
from app.middleware import RequestLoggingMiddleware
from app.models import MerchantRule, PasswordResetToken, Transaction

setup_logging()
logger = logging.getLogger(__name__)
settings = get_settings()


def _recategorize_lic_investments() -> None:
    categorizer = CategorizationService()
    with SessionLocal() as db:
        candidates = (
            db.query(Transaction)
            .filter(Transaction.category != "Investment")
            .filter(
                Transaction.description.ilike("%lic%")
                | Transaction.description.ilike("%life insurance corp%")
            )
            .all()
        )
        updated = 0
        for txn in candidates:
            if categorizer._is_investment(txn.description.upper()):
                txn.category = "Investment"
                updated += 1
        if updated:
            db.commit()
            logger.info("Recategorized %s LIC transactions as Investment", updated)


def create_app() -> FastAPI:
    app = FastAPI(
        title=settings.app_name,
        version=settings.app_version,
        docs_url="/docs",
        redoc_url="/redoc",
        openapi_url="/openapi.json",
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    app.add_middleware(RequestLoggingMiddleware)

    app.include_router(health.router)
    app.include_router(auth.router, prefix="/api")
    app.include_router(statements.router, prefix="/api")
    app.include_router(transactions.router, prefix="/api")
    app.include_router(merchant_rules.router, prefix="/api")
    app.include_router(profile.router, prefix="/api")
    app.include_router(onboarding.router, prefix="/api")
    app.include_router(dashboard.router, prefix="/api")
    app.include_router(ai.router, prefix="/api")

    @app.on_event("startup")
    def on_startup() -> None:
        Base.metadata.create_all(bind=engine)
        inspector = inspect(engine)
        if inspector.has_table("bank_statements"):
            columns = {column["name"] for column in inspector.get_columns("bank_statements")}
            if "bank_name" not in columns:
                with engine.begin() as connection:
                    connection.execute(text("ALTER TABLE bank_statements ADD COLUMN bank_name VARCHAR(128)"))
        if inspector.has_table("users"):
            user_columns = {column["name"] for column in inspector.get_columns("users")}
            profile_columns = {
                "full_name": "VARCHAR(128)",
                "date_of_birth": "DATE",
                "monthly_income": "NUMERIC(12,2)",
                "monthly_savings_goal": "NUMERIC(12,2)",
                "monthly_rent": "NUMERIC(12,2)",
                "monthly_emi": "NUMERIC(12,2)",
            }
            for column_name, column_type in profile_columns.items():
                if column_name not in user_columns:
                    with engine.begin() as connection:
                        connection.execute(text(f"ALTER TABLE users ADD COLUMN {column_name} {column_type}"))
        if not inspector.has_table("password_reset_tokens"):
            PasswordResetToken.__table__.create(bind=engine, checkfirst=True)
        if not inspector.has_table("user_merchant_rules"):
            MerchantRule.__table__.create(bind=engine, checkfirst=True)
        _recategorize_lic_investments()
        logger.info(
            "Application started environment=%s aws_secrets=%s",
            settings.environment,
            settings.use_aws_secrets,
        )

    @app.exception_handler(StarletteHTTPException)
    async def http_exception_handler(request: Request, exc: StarletteHTTPException):
        logger.warning("HTTP error path=%s status=%s detail=%s", request.url.path, exc.status_code, exc.detail)
        return JSONResponse(status_code=exc.status_code, content={"detail": exc.detail})

    @app.exception_handler(RequestValidationError)
    async def validation_exception_handler(request: Request, exc: RequestValidationError):
        logger.warning("Validation error path=%s errors=%s", request.url.path, exc.errors())
        return JSONResponse(status_code=422, content={"detail": exc.errors()})

    @app.exception_handler(Exception)
    async def unhandled_exception_handler(request: Request, exc: Exception):
        logger.exception("Unhandled error path=%s", request.url.path)
        return JSONResponse(status_code=500, content={"detail": "Internal server error"})

    return app


app = create_app()
