from typing import Any
import redis
from fastapi import APIRouter, BackgroundTasks, Depends, Header, HTTPException, Response, status

from app.agents.conversational_research import ConversationalResearchAgent
from app.core.config import Settings, get_settings
from app.core.metrics import telemetry
from app.core.security import verify_internal_secret
from app.schemas.research import (
    CancelResearchRequest,
    ConversationRequest,
    ConversationResponse,
    DispatchResearchRequest,
)
from app.services.pdf_generator import render_report_pdf
from app.services.pipeline_runner import execute_research_pipeline, mark_cancelled
from app.workers.celery_app import celery_app
from app.workers.tasks import run_research_investigation_task

router = APIRouter(prefix="/internal/v1", tags=["internal"])


def require_internal_auth(
    x_internal_secret: str | None = Header(default=None, alias="X-Internal-Secret"),
    settings: Settings = Depends(get_settings),
) -> None:
    if not verify_internal_secret(x_internal_secret, settings.internal_service_secret):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid internal service credential.")


@router.post("/research/dispatch", dependencies=[Depends(require_internal_auth)])
async def dispatch_research(
    req: DispatchResearchRequest,
    background_tasks: BackgroundTasks,
    settings: Settings = Depends(get_settings),
) -> dict[str, str]:
    # Prefer Celery + Redis queue; if broker unreachable in single-node dev, fall back to FastAPI BackgroundTasks
    try:
        r = redis.from_url(settings.redis_url, socket_connect_timeout=1.0)
        r.ping()
        async_result = run_research_investigation_task.delay(req.model_dump())
        return {"status": "QUEUED", "task_id": async_result.id, "executor": "celery"}
    except Exception:
        background_tasks.add_task(execute_research_pipeline, req, settings)
        return {"status": "QUEUED", "task_id": f"bg-{req.investigation_id}", "executor": "fastapi-background"}


@router.post("/research/cancel", dependencies=[Depends(require_internal_auth)])
async def cancel_research(
    req: CancelResearchRequest,
    settings: Settings = Depends(get_settings),
) -> dict[str, str]:
    mark_cancelled(req.investigation_id, settings)
    if req.task_id and not req.task_id.startswith("bg-"):
        try:
            celery_app.control.revoke(req.task_id, terminate=False)
        except Exception:
            pass
    return {"status": "CANCEL_SIGNALED", "investigation_id": req.investigation_id}


@router.post("/conversation/ask", response_model=ConversationResponse, dependencies=[Depends(require_internal_auth)])
async def conversation_ask(req: ConversationRequest) -> ConversationResponse:
    agent = ConversationalResearchAgent()
    return await agent.run(req)


@router.post("/reports/pdf", dependencies=[Depends(require_internal_auth)])
async def generate_report_pdf(report_payload: dict[str, Any]) -> Response:
    pdf_bytes = render_report_pdf(report_payload)
    return Response(content=pdf_bytes, media_type="application/pdf")


@router.get("/telemetry", dependencies=[Depends(require_internal_auth)])
async def get_telemetry(settings: Settings = Depends(get_settings)) -> dict[str, Any]:
    snap = telemetry.snapshot()
    queue_depth = 0
    try:
        r = redis.from_url(settings.redis_url, socket_connect_timeout=1.0)
        queue_depth = int(r.llen("celery"))
    except Exception:
        queue_depth = 0

    snap.update(
        {
            "tinyfish_configured": settings.is_tinyfish_configured(),
            "tinyfish_connectivity": snap["tinyfish_connectivity"]
            if settings.is_tinyfish_configured()
            else "MISSING_API_KEY",
            "llm_provider": settings.llm_provider,
            "llm_model": settings.llm_model,
            "llm_configured": settings.is_llm_configured(),
            "queue_depth": queue_depth,
        }
    )
    return snap
