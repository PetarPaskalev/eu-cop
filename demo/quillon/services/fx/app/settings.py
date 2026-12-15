from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_prefix="QUILLON_", extra="ignore")

    database_url: str = "postgresql://fx@localhost:5432/fx"
    port: int = 4360
    log_level: str = "INFO"
    aws_region: str = "eu-central-1"
    page_size_max: int = 500
    statement_timeout_ms: int = 30000


settings = Settings()
