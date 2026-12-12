import asyncio
import uuid
from datetime import datetime, timezone
from typing import Awaitable, Callable
from urllib.parse import urlparse

from app.core.security import OutboundUrlBlockedError, sanitize_untrusted_text, validate_outbound_url
from app.integrations.tinyfish_client import TinyFishClient, TinyFishConfigurationError, TinyFishRunResult
from app.schemas.research import PlannedSourceTarget, ResearchPlanOutput, SourceRecord


class WebResearchAgent:
    """Agent 3: Executes genuine TinyFish Web Agent tasks and builds source-linked records."""

    def __init__(self, tinyfish_client: TinyFishClient | None = None) -> None:
        self.tinyfish_client = tinyfish_client or TinyFishClient()

    async def run(
        self,
        investigation_id: str,
        plan: ResearchPlanOutput,
        on_source_progress: Callable[[str, list[SourceRecord]], Awaitable[None]] | None = None,
    ) -> list[SourceRecord]:
        # Fail fast with explicit configuration error if TINYFISH_API_KEY is missing
        if not self.tinyfish_client.settings.is_tinyfish_configured():
            raise TinyFishConfigurationError(
                "TINYFISH_API_KEY is not configured. Please configure TINYFISH_API_KEY in the backend environment to execute real web research."
            )

        collected: list[SourceRecord] = []
        lock = asyncio.Lock()

        async def process_target(target: PlannedSourceTarget) -> None:
            result = await self.tinyfish_client.run_web_agent(url=target.url, goal=target.goal)
            records = self._convert_result_to_sources(investigation_id, target, result)
            async with lock:
                collected.extend(records)
                if on_source_progress:
                    await on_source_progress(f"Processed {target.source_name} ({result.status})", list(collected))

        await asyncio.gather(*(process_target(t) for t in plan.source_targets))
        return collected

    def _convert_result_to_sources(
        self,
        investigation_id: str,
        target: PlannedSourceTarget,
        result: TinyFishRunResult,
    ) -> list[SourceRecord]:
        now = datetime.now(timezone.utc).isoformat()
        records: list[SourceRecord] = []

        if result.status in ("FAILED", "TIMEOUT", "BLOCKED"):
            records.append(
                SourceRecord(
                    source_id=f"src-{uuid.uuid4().hex[:12]}",
                    investigation_id=investigation_id,
                    title=target.source_name,
                    url=result.actual_url or target.url,
                    domain=target.domain,
                    retrieved_at=now,
                    publication_type=target.publication_type,
                    extraction_status=result.status,
                    source_reliability_assessment=target.reliability_tier,
                    limitations="Source retrieval did not complete; no unverified content assumed.",
                    error_message=result.error_message,
                    tinyfish_run_id=result.run_id,
                )
            )
            return records

        # Primary page record
        if result.extracted_text or result.abstract:
            actual_url = result.actual_url or target.url
            domain = urlparse(actual_url).hostname or target.domain
            records.append(
                SourceRecord(
                    source_id=f"src-{uuid.uuid4().hex[:12]}",
                    investigation_id=investigation_id,
                    title=result.title or target.source_name,
                    url=actual_url,
                    domain=domain,
                    authors=result.authors,
                    publication_date=result.publication_date,
                    retrieved_at=now,
                    publication_type=result.publication_type or target.publication_type,
                    abstract=result.abstract,
                    extracted_text=result.extracted_text,
                    extraction_status="SUCCESS" if result.status == "COMPLETED" else "PARTIAL",
                    source_reliability_assessment=target.reliability_tier,
                    limitations="Search/index page extraction; verify full-text PDF when making clinical interpretations.",
                    tinyfish_run_id=result.run_id,
                )
            )

        # Nested individual study records returned by TinyFish extraction
        for item in result.findings[:4]:
            if not isinstance(item, dict):
                continue
            item_url = str(item.get("url") or result.actual_url or target.url)
            try:
                item_url = validate_outbound_url(item_url, resolve_dns=False)
            except OutboundUrlBlockedError:
                continue

            item_title = sanitize_untrusted_text(str(item.get("title") or ""), 280)
            item_abs = sanitize_untrusted_text(str(item.get("abstract") or item.get("summary") or item.get("outcome") or ""), 2500)
            if not item_title and not item_abs:
                continue

            authors_raw = item.get("authors") or []
            authors = [sanitize_untrusted_text(str(a), 100) for a in authors_raw[:8]] if isinstance(authors_raw, list) else []
            domain = urlparse(item_url).hostname or target.domain
            records.append(
                SourceRecord(
                    source_id=f"src-{uuid.uuid4().hex[:12]}",
                    investigation_id=investigation_id,
                    title=item_title or target.source_name,
                    url=item_url,
                    domain=domain,
                    authors=authors,
                    publication_date=sanitize_untrusted_text(str(item.get("publication_date") or ""), 60) or None,
                    retrieved_at=now,
                    publication_type=sanitize_untrusted_text(str(item.get("publication_type") or target.publication_type), 80),
                    abstract=item_abs or None,
                    extracted_text=item_abs or None,
                    extraction_status="SUCCESS",
                    source_reliability_assessment=target.reliability_tier,
                    limitations="Extracted from public summary metadata via TinyFish web agent.",
                    tinyfish_run_id=result.run_id,
                )
            )

        if not records:
            records.append(
                SourceRecord(
                    source_id=f"src-{uuid.uuid4().hex[:12]}",
                    investigation_id=investigation_id,
                    title=target.source_name,
                    url=result.actual_url or target.url,
                    domain=target.domain,
                    retrieved_at=now,
                    publication_type=target.publication_type,
                    extraction_status="PARTIAL",
                    source_reliability_assessment=target.reliability_tier,
                    limitations="TinyFish completed navigation but returned empty extractable text.",
                    tinyfish_run_id=result.run_id,
                )
            )

        return records
