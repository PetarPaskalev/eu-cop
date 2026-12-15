from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_prefix="QUILLON_", extra="ignore")

    database_url: str = "postgresql://fraud@localhost:5432/fraud"
    port: int = 4200
    log_level: str = "INFO"
    aws_region: str = "eu-central-1"
    page_size_max: int = 100
    statement_timeout_ms: int = 5000


settings = Settings()
