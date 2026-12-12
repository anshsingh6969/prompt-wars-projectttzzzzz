import asyncio
from typing import Any

from app.schemas.research import DispatchResearchRequest
from app.services.pipeline_runner import execute_research_pipeline
from app.workers.celery_app import celery_app


@celery_app.task(name="mediscope.run_research_investigation", bind=True)
def run_research_investigation_task(self, payload: dict[str, Any]) -> dict[str, Any]:
    req = DispatchResearchRequest(**payload)
    return asyncio.run(execute_research_pipeline(req))
