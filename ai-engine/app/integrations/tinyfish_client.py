import asyncio
import json
import logging
from dataclasses import dataclass, field
from typing import Any, Callable, Awaitable

import httpx

from app.core.config import Settings, get_settings
from app.core.metrics import telemetry
from app.core.security import OutboundUrlBlockedError, sanitize_untrusted_text, validate_outbound_url

logger = logging.getLogger(__name__)


class TinyFishConfigurationError(RuntimeError):
    """Raised when TINYFISH_API_KEY is missing or invalid."""


@dataclass
class TinyFishRunResult:
    url: str
    status: str  # COMPLETED | PARTIAL | FAILED | TIMEOUT | BLOCKED
    run_id: str | None = None
    title: str = ""
    actual_url: str = ""
    authors: list[str] = field(default_factory=list)
    publication_date: str | None = None
    publication_type: str = "Scientific Web Source"
    abstract: str | None = None
    extracted_text: str | None = None
    findings: list[dict[str, Any]] = field(default_factory=list)
    progress_events: list[str] = field(default_factory=list)
    error_message: str | None = None


class TinyFishClient:
    """Genuine streaming client for TinyFish Web Agent SSE API (POST /v1/automation/run-sse)."""

    def __init__(self, settings: Settings | None = None) -> None:
        self.settings = settings or get_settings()
        self._semaphore = asyncio.Semaphore(max(1, self.settings.tinyfish_max_concurrent_requests))

    async def run_web_agent(
        self,
        url: str,
        goal: str,
        on_progress: Callable[[str], Awaitable[None]] | None = None,
    ) -> TinyFishRunResult:
        if not self.settings.is_tinyfish_configured():
            raise TinyFishConfigurationError(
                "TINYFISH_API_KEY is not configured. Set a valid TINYFISH_API_KEY in backend environment variables to run live TinyFish web research."
            )

        try:
            validated_url = validate_outbound_url(url, resolve_dns=False)
        except OutboundUrlBlockedError as exc:
            telemetry.record_tinyfish(False, "BLOCKED")
            return TinyFishRunResult(
                url=url,
                status="BLOCKED",
                actual_url=url,
                error_message=f"Outbound URL blocked by SSRF policy: {exc}",
            )

        headers = {
            "X-API-Key": self.settings.tinyfish_api_key.strip(),
            "Content-Type": "application/json",
            "Accept": "text/event-stream",
        }
        body = {"url": validated_url, "goal": goal}

        max_attempts = 2
        last_error: str | None = None

        async with self._semaphore:
            for attempt in range(1, max_attempts + 1):
                try:
                    result = await self._execute_sse(validated_url, headers, body, on_progress)
                    if result.status in ("COMPLETED", "PARTIAL"):
                        telemetry.record_tinyfish(True, "CONNECTED")
                        return result
                    # Do not retry deterministic client/policy errors
                    last_error = result.error_message
                    if result.status == "BLOCKED":
                        telemetry.record_tinyfish(False, "BLOCKED")
                        return result
                except httpx.TimeoutException:
                    last_error = f"TinyFish request timed out after {self.settings.tinyfish_timeout_seconds}s"
                    if attempt == max_attempts:
                        telemetry.record_tinyfish(False, "TIMEOUT")
                        return TinyFishRunResult(
                            url=validated_url,
                            actual_url=validated_url,
                            status="TIMEOUT",
                            error_message=last_error,
                        )
                except httpx.HTTPStatusError as exc:
                    status_code = exc.response.status_code
                    last_error = f"TinyFish API HTTP {status_code}: {exc.response.text[:250]}"
                    telemetry.record_tinyfish(False, f"HTTP_{status_code}")
                    if 400 <= status_code < 500:
                        return TinyFishRunResult(
                            url=validated_url,
                            actual_url=validated_url,
                            status="FAILED",
                            error_message=last_error,
                        )
                except httpx.RequestError as exc:
                    last_error = f"TinyFish transport error: {exc}"
                    if attempt == max_attempts:
                        telemetry.record_tinyfish(False, "ERROR")
                        return TinyFishRunResult(
                            url=validated_url,
                            actual_url=validated_url,
                            status="FAILED",
                            error_message=last_error,
                        )
                await asyncio.sleep(1.0)

        telemetry.record_tinyfish(False, "FAILED")
        return TinyFishRunResult(
            url=validated_url,
            actual_url=validated_url,
            status="FAILED",
            error_message=last_error or "TinyFish execution did not complete.",
        )

    async def _execute_sse(
        self,
        target_url: str,
        headers: dict[str, str],
        body: dict[str, str],
        on_progress: Callable[[str], Awaitable[None]] | None,
    ) -> TinyFishRunResult:
        timeout = httpx.Timeout(
            connect=15.0,
            read=float(self.settings.tinyfish_timeout_seconds),
            write=15.0,
            pool=15.0,
        )
        run_id: str | None = None
        progress_events: list[str] = []
        complete_payload: dict[str, Any] | None = None

        async with httpx.AsyncClient(timeout=timeout, follow_redirects=False) as client:
            async with client.stream(
                "POST",
                self.settings.tinyfish_api_url,
                headers=headers,
                json=body,
            ) as response:
                if response.status_code >= 400:
                    await response.aread()
                    response.raise_for_status()
                async for line in response.aiter_lines():
                    if not line:
                        continue
                    stripped = line.strip()
                    if not stripped.startswith("data:"):
                        continue
                    raw_data = stripped[5:].strip()
                    if not raw_data or raw_data == "[DONE]":
                        continue
                    try:
                        event = json.loads(raw_data)
                    except json.JSONDecodeError:
                        continue

                    ev_type = str(event.get("type") or event.get("event") or "").upper()
                    run_id = run_id or event.get("run_id") or event.get("runId")

                    if ev_type == "STARTED":
                        msg = f"TinyFish browser session started for {target_url}"
                        progress_events.append(msg)
                        if on_progress:
                            await on_progress(msg)
                    elif ev_type == "PROGRESS":
                        purpose = sanitize_untrusted_text(str(event.get("purpose") or event.get("message") or "Navigating page"), 240)
                        progress_events.append(purpose)
                        if on_progress:
                            await on_progress(purpose)
                    elif ev_type == "COMPLETE":
                        complete_payload = event
                        break
                    elif "resultJson" in event or "result" in event:
                        complete_payload = event

        if not complete_payload:
            return TinyFishRunResult(
                url=target_url,
                actual_url=target_url,
                status="FAILED",
                run_id=run_id,
                progress_events=progress_events,
                error_message="TinyFish SSE stream ended without a COMPLETE event.",
            )

        terminal_status = str(complete_payload.get("status") or "COMPLETED").upper()
        if terminal_status in ("FAILED", "CANCELLED"):
            err = complete_payload.get("error") or complete_payload.get("message") or f"TinyFish run ended with status {terminal_status}"
            return TinyFishRunResult(
                url=target_url,
                actual_url=target_url,
                status="FAILED",
                run_id=run_id,
                progress_events=progress_events,
                error_message=sanitize_untrusted_text(str(err), 400),
            )

        raw_result = complete_payload.get("resultJson") or complete_payload.get("result") or {}
        if isinstance(raw_result, str):
            try:
                raw_result = json.loads(raw_result)
            except json.JSONDecodeError:
                raw_result = {"extracted_text": raw_result}

        if not isinstance(raw_result, dict):
            raw_result = {"extracted_text": str(raw_result)}

        actual_url = str(raw_result.get("url") or raw_result.get("source_url") or target_url)
        try:
            actual_url = validate_outbound_url(actual_url, resolve_dns=False)
        except OutboundUrlBlockedError:
            actual_url = target_url

        title = sanitize_untrusted_text(str(raw_result.get("title") or raw_result.get("page_title") or target_url), 300)
        authors_raw = raw_result.get("authors") or []
        authors = [sanitize_untrusted_text(str(a), 120) for a in authors_raw[:12]] if isinstance(authors_raw, list) else []
        pub_date = sanitize_untrusted_text(str(raw_result.get("publication_date") or ""), 60) or None
        pub_type = sanitize_untrusted_text(str(raw_result.get("publication_type") or "Scientific Web Source"), 80)
        abstract = sanitize_untrusted_text(str(raw_result.get("abstract") or raw_result.get("summary") or ""), 3000) or None
        extracted_text = sanitize_untrusted_text(
            str(raw_result.get("extracted_text") or raw_result.get("content") or abstract or ""),
            10000,
        ) or None

        findings_raw = raw_result.get("studies") or raw_result.get("findings") or raw_result.get("articles") or []
        findings = findings_raw if isinstance(findings_raw, list) else []

        status_out = "COMPLETED" if (extracted_text or findings) else "PARTIAL"
        return TinyFishRunResult(
            url=target_url,
            actual_url=actual_url,
            status=status_out,
            run_id=run_id,
            title=title,
            authors=authors,
            publication_date=pub_date,
            publication_type=pub_type,
            abstract=abstract,
            extracted_text=extracted_text,
            findings=findings,
            progress_events=progress_events,
        )
