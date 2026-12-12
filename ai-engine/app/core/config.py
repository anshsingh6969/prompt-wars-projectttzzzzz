from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    app_env: str = "development"
    log_level: str = "INFO"

    mongodb_uri: str = "mongodb://localhost:27017/mediscope_ai"
    mongodb_database: str = "mediscope_ai"
    redis_url: str = "redis://localhost:6379/0"
    celery_broker_url: str = "redis://localhost:6379/0"
    celery_result_backend: str = "redis://localhost:6379/1"

    internal_service_secret: str = "dev-internal-secret-change-me"

    # TinyFish Web Agent API (Backend-Only)
    tinyfish_api_key: str = ""
    tinyfish_api_url: str = "https://agent.tinyfish.ai/v1/automation/run-sse"
    tinyfish_timeout_seconds: int = 90
    tinyfish_max_concurrent_requests: int = 3

    # Configurable LLM Provider (Backend-Only)
    llm_provider: str = "openai"
    llm_model: str = "gpt-4o-mini"
    llm_api_key: str = ""
    llm_base_url: str = ""
    llm_timeout_seconds: int = 45
    llm_max_retries: int = 2

    def is_tinyfish_configured(self) -> bool:
        key = (self.tinyfish_api_key or "").strip()
        return bool(key) and not key.startswith("replace-with-")

    def is_llm_configured(self) -> bool:
        key = (self.llm_api_key or "").strip()
        return bool(key) and not key.startswith("replace-with-")


@lru_cache
def get_settings() -> Settings:
    return Settings()
