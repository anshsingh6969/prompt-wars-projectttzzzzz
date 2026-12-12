import logging
from typing import Any

import httpx
import redis

from app.agents.contradiction_detection import ContradictionDetectionAgent
from app.agents.evidence_analysis import EvidenceAnalysisAgent
from app.agents.intelligence_report import IntelligenceReportAgent
from app.agents.query_understanding import QueryUnderstandingAgent
from app.agents.research_planning import ResearchPlanningAgent
from app.agents.web_research import WebResearchAgent
from app.core.config import Settings, get_settings
from app.core.metrics import telemetry
from app.integrations.tinyfish_client import TinyFishClient, TinyFishConfigurationError
from app.schemas.research import DispatchResearchRequest, SourceRecord

logger = logging.getLogger(__name__)


def is_cancelled(investigation_id: str, settings: Settings) -> bool:
    try:
        r = redis.from_url(settings.redis_url, socket_connect_timeout=1.5)
        return bool(r.get(f"mediscope:cancel:{investigation_id}"))
    except Exception:
        return False


def mark_cancelled(investigation_id: str, settings: Settings) -> None:
    try:
        r = redis.from_url(settings.redis_url, socket_connect_timeout=1.5)
        r.setex(f"mediscope:cancel:{investigation_id}", 3600, "1")
    except Exception:
        pass


async def _send_progress(callback_url: str, secret: str, payload: dict[str, Any]) -> None:
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.post(
                callback_url,
                headers={"X-Internal-Secret": secret, "Content-Type": "application/json"},
                json=payload,
            )
            resp.raise_for_status()
    except Exception as exc:
        logger.warning("Failed sending progress callback to Spring Boot: %s", exc)


async def execute_research_pipeline(
    req: DispatchResearchRequest,
    settings: Settings | None = None,
    tinyfish_client: TinyFishClient | None = None,
) -> dict[str, Any]:
    settings = settings or get_settings()
    telemetry.worker_started()

    agent_states = {
        "query_understanding": "IDLE",
        "research_planning": "IDLE",
        "web_research": "IDLE",
        "evidence_analysis": "IDLE",
        "contradiction_detection": "IDLE",
        "intelligence_report": "IDLE",
        "conversational_research": "IDLE",
    }

    try:
        if is_cancelled(req.investigation_id, settings):
            return {"status": "CANCELLED"}

        # Stage 1 & 2: Query Understanding + Research Planning
        agent_states["query_understanding"] = "ACTIVE"
        await _send_progress(
            req.callback_url,
            settings.internal_service_secret,
            {
                "status": "PLANNING",
                "currentStage": "Agent 1 & 2: Understanding query and building scientific search strategy",
                "progressPercent": 12,
                "activeAgents": agent_states,
            },
        )

        q_agent = QueryUnderstandingAgent()
        understanding = await q_agent.run(req.question, req.mode, req.comparison_targets)
        agent_states["query_understanding"] = "COMPLETED"
        agent_states["research_planning"] = "ACTIVE"

        p_agent = ResearchPlanningAgent()
        plan = p_agent.run(req.question, understanding, req.mode, req.objectives)
        agent_states["research_planning"] = "COMPLETED"

        if is_cancelled(req.investigation_id, settings):
            return {"status": "CANCELLED"}

        # Stage 3: Web Research via TinyFish
        agent_states["web_research"] = "ACTIVE"
        await _send_progress(
            req.callback_url,
            settings.internal_service_secret,
            {
                "status": "RESEARCHING",
                "currentStage": f"Agent 3: Dispatching TinyFish web agents across {len(plan.source_targets)} biomedical sources",
                "progressPercent": 30,
                "sourcesTargetCount": plan.target_source_count,
                "activeAgents": agent_states,
                "researchPlan": plan.model_dump(),
            },
        )

        w_agent = WebResearchAgent(tinyfish_client=tinyfish_client)

        async def on_src_progress(msg: str, current_sources: list[SourceRecord]) -> None:
            ok_count = sum(1 for s in current_sources if s.extraction_status != "FAILED")
            pct = min(62, 30 + int((len(current_sources) / max(1, plan.target_source_count)) * 30))
            await _send_progress(
                req.callback_url,
                settings.internal_service_secret,
                {
                    "status": "RESEARCHING",
                    "currentStage": f"TinyFish: {msg}",
                    "progressPercent": pct,
                    "sourcesCollectedCount": ok_count,
                    "activeAgents": agent_states,
                    "sources": [s.model_dump() for s in current_sources],
                },
            )

        sources = await w_agent.run(req.investigation_id, plan, on_source_progress=on_src_progress)
        agent_states["web_research"] = "COMPLETED"

        if is_cancelled(req.investigation_id, settings):
            return {"status": "CANCELLED"}

        # Stage 4 & 5: Evidence Analysis + Contradiction Detection
        agent_states["evidence_analysis"] = "ACTIVE"
        await _send_progress(
            req.callback_url,
            settings.internal_service_secret,
            {
                "status": "ANALYZING",
                "currentStage": "Agent 4 & 5: Analyzing study methodology, sample sizes, and contradictions",
                "progressPercent": 72,
                "activeAgents": agent_states,
                "sources": [s.model_dump() for s in sources],
            },
        )

        e_agent = EvidenceAnalysisAgent()
        evidence = await e_agent.run(req.question, sources)
        agent_states["evidence_analysis"] = "COMPLETED"

        agent_states["contradiction_detection"] = "ACTIVE"
        c_agent = ContradictionDetectionAgent()
        contradictions = await c_agent.run(req.question, evidence)
        agent_states["contradiction_detection"] = "COMPLETED"

        if is_cancelled(req.investigation_id, settings):
            return {"status": "CANCELLED"}

        # Stage 6: Intelligence Report Generation
        agent_states["intelligence_report"] = "ACTIVE"
        await _send_progress(
            req.callback_url,
            settings.internal_service_secret,
            {
                "status": "GENERATING_REPORT",
                "currentStage": "Agent 6: Compiling citation-locked research dossier",
                "progressPercent": 90,
                "evidenceCount": len(evidence),
                "contradictionCount": len(contradictions),
                "activeAgents": agent_states,
                "evidence": [e.model_dump() for e in evidence],
            },
        )

        r_agent = IntelligenceReportAgent()
        report = await r_agent.run(req.question, req.mode, plan, sources, evidence, contradictions)
        agent_states["intelligence_report"] = "COMPLETED"

        success_sources = [s for s in sources if s.extraction_status in ("SUCCESS", "PARTIAL")]
        failed_sources = [s for s in sources if s.extraction_status in ("FAILED", "TIMEOUT", "BLOCKED")]

        final_status = "COMPLETED"
        partial_note = None
        if not success_sources and failed_sources:
            final_status = "FAILED"
            partial_note = "All external source extractions failed or timed out."
        elif failed_sources and success_sources:
            final_status = "PARTIAL"
            partial_note = f"{len(success_sources)} source(s) retrieved; {len(failed_sources)} source(s) failed or timed out."

        final_payload = {
            "status": final_status,
            "currentStage": "Investigation finalized" if final_status != "FAILED" else "Investigation failed during retrieval",
            "progressPercent": 100,
            "sourcesCollectedCount": len(success_sources),
            "evidenceCount": len(evidence),
            "contradictionCount": len(contradictions),
            "partialCompletionNote": partial_note,
            "errorMessage": partial_note if final_status == "FAILED" else None,
            "activeAgents": agent_states,
            "sources": [s.model_dump() for s in sources],
            "evidence": [e.model_dump() for e in evidence],
            "report": report.model_dump(),
        }
        await _send_progress(req.callback_url, settings.internal_service_secret, final_payload)
        return final_payload

    except TinyFishConfigurationError as exc:
        agent_states["web_research"] = "ERROR"
        err_payload = {
            "status": "FAILED",
            "currentStage": "TinyFish API key configuration required",
            "progressPercent": 30,
            "errorMessage": str(exc),
            "activeAgents": agent_states,
        }
        await _send_progress(req.callback_url, settings.internal_service_secret, err_payload)
        return err_payload

    except Exception as exc:
        logger.exception("Unhandled pipeline failure for %s", req.investigation_id)
        err_payload = {
            "status": "FAILED",
            "currentStage": "Research pipeline encountered an unexpected error",
            "progressPercent": 100,
            "errorMessage": str(exc),
            "activeAgents": agent_states,
        }
        await _send_progress(req.callback_url, settings.internal_service_secret, err_payload)
        return err_payload

    finally:
        telemetry.worker_finished()
