from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: str = "postgresql+asyncpg://vacation:vacation@localhost:5432/vacation_home"
    db_pool_size: int = 20
    db_max_overflow: int = 20

    jwt_secret: str = "change-me-in-production"
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 60 * 24 * 7

    cors_origins: list[str] = ["http://localhost:3000"]
    upload_dir: str = "uploads"
    max_upload_mb: int = 10
    service_fee_rate: float = 0.10
    seed_demo_data: bool = True


settings = Settings()
