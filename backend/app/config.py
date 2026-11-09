from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    app_name: str = "AI Expense Tracker"
    app_version: str = "1.0.0"
    environment: str = "development"
    debug: bool = False
    log_level: str = "INFO"

    use_aws_secrets: bool = False
    aws_secrets_name: str = ""

    database_url: str = "postgresql://postgres:postgres@localhost:5432/expense_tracker"
    jwt_secret_key: str = "change-me-in-production"
    jwt_algorithm: str = "HS256"
    jwt_access_token_expire_minutes: int = 60

    aws_access_key_id: str = ""
    aws_secret_access_key: str = ""
    aws_region: str = "ap-south-1"
    s3_bucket_name: str = "expense-tracker-statements"
    s3_signed_url_expiry_seconds: int = 3600
    storage_backend: str = "auto"

    openai_api_key: str = ""
    openai_model: str = "gpt-4o-mini"

    max_upload_size_mb: int = 10
    cors_origins: str = "http://localhost:3000"
    frontend_url: str = "http://localhost:3000"

    smtp_host: str = ""
    smtp_port: int = 587
    smtp_user: str = ""
    smtp_password: str = ""
    smtp_from_email: str = "noreply@finai-tracker.local"
    smtp_use_tls: bool = True
    password_reset_expire_minutes: int = 60

    @property
    def max_upload_size_bytes(self) -> int:
        return self.max_upload_size_mb * 1024 * 1024

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


def _build_settings() -> Settings:
    base = Settings()
    if not base.use_aws_secrets or not base.aws_secrets_name:
        return base

    from app.secrets.aws_secrets import fetch_secret, map_secret_values

    payload = fetch_secret(base.aws_secrets_name, base.aws_region)
    overrides = map_secret_values(payload)
    return Settings(**{**base.model_dump(), **overrides})


@lru_cache
def get_settings() -> Settings:
    return _build_settings()


def reload_settings() -> Settings:
    get_settings.cache_clear()
    return get_settings()
