import uuid
from fastapi import FastAPI, Request
from app.api.internal import router as internal_router
from app.core.config import get_settings
from app.core.logging_utils import configure_logging

settings = get_settings()
configure_logging(settings.log_level)

app = FastAPI(
    title="MEDISCOPE AI Research Engine",
    version="1.0.0",
    docs_url=None if settings.app_env == "production" else "/docs",
    redoc_url=None,
)


@app.middleware("http")
async def correlation_middleware(request: Request, call_next):
    corr_id = request.headers.get("X-Correlation-ID") or uuid.uuid4().hex
    response = await call_next(request)
    response.headers["X-Correlation-ID"] = corr_id
    return response


@app.get("/health")
async def health() -> dict[str, str]:
    return {"status": "UP", "service": "mediscope-ai-engine"}


app.include_router(internal_router)
