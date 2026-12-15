from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_prefix="QUILLON_", extra="ignore")

    database_url: str = "postgresql://tax_reports@localhost:5432/tax_reports"
    port: int = 4400
    log_level: str = "INFO"
    aws_region: str = "eu-central-1"
    page_size_max: int = 200
    statement_timeout_ms: int = 15000


settings = Settings()
