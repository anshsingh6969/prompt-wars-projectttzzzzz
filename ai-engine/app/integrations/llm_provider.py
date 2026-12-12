import asyncio
import json
import logging
import time
from typing import Any

import httpx

from app.core.config import Settings, get_settings
from app.core.metrics import telemetry

logger = logging.getLogger(__name__)


class LLMConfigurationError(RuntimeError):
    """Raised when LLM_API_KEY is not configured."""


class LLMProvider:
    """Configurable multi-provider LLM abstraction (OpenAI, Anthropic, Gemini, OpenAI-compatible)."""

    def __init__(self, settings: Settings | None = None) -> None:
        self.settings = settings or get_settings()

    def is_available(self) -> bool:
        return self.settings.is_llm_configured()

    async def complete_json(self, system_prompt: str, user_prompt: str, max_tokens: int = 1800) -> dict[str, Any]:
        text = await self.complete_text(
            system_prompt + "\nRespond strictly with valid JSON matching the requested schema.",
            user_prompt,
            max_tokens=max_tokens,
            json_mode=True,
        )
        cleaned = text.strip()
        if cleaned.startswith("```"):
            cleaned = cleaned.strip("`")
            if cleaned.startswith("json"):
                cleaned = cleaned[4:].strip()
        return json.loads(cleaned)

    async def complete_text(
        self,
        system_prompt: str,
        user_prompt: str,
        max_tokens: int = 1600,
        json_mode: bool = False,
    ) -> str:
        if not self.is_available():
            raise LLMConfigurationError("LLM_API_KEY is not configured.")

        provider = self.settings.llm_provider.lower().strip()
        attempts = max(1, self.settings.llm_max_retries + 1)
        last_err: Exception | None = None

        for attempt in range(1, attempts + 1):
            t0 = time.perf_counter()
            try:
                if provider in ("openai", "openai_compatible"):
                    result = await self._call_openai(system_prompt, user_prompt, max_tokens, json_mode)
                elif provider == "anthropic":
                    result = await self._call_anthropic(system_prompt, user_prompt, max_tokens)
                elif provider == "gemini":
                    result = await self._call_gemini(system_prompt, user_prompt, max_tokens, json_mode)
                else:
                    raise ValueError(f"Unsupported LLM_PROVIDER: {provider}")

                telemetry.record_llm(True, (time.perf_counter() - t0) * 1000)
                return result
            except (httpx.HTTPError, ValueError) as exc:
                telemetry.record_llm(False, (time.perf_counter() - t0) * 1000)
                last_err = exc
                if attempt < attempts:
                    await asyncio.sleep(1.0 * attempt)

        raise RuntimeError(f"LLM request failed after {attempts} attempts: {last_err}")

    async def _call_openai(self, system_prompt: str, user_prompt: str, max_tokens: int, json_mode: bool) -> str:
        base_url = (self.settings.llm_base_url or "https://api.openai.com/v1").rstrip("/")
        payload: dict[str, Any] = {
            "model": self.settings.llm_model,
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
            "temperature": 0.1,
            "max_tokens": max_tokens,
        }
        if json_mode:
            payload["response_format"] = {"type": "json_object"}

        async with httpx.AsyncClient(timeout=float(self.settings.llm_timeout_seconds)) as client:
            resp = await client.post(
                f"{base_url}/chat/completions",
                headers={
                    "Authorization": f"Bearer {self.settings.llm_api_key.strip()}",
                    "Content-Type": "application/json",
                },
                json=payload,
            )
            resp.raise_for_status()
            data = resp.json()
            return data["choices"][0]["message"]["content"]

    async def _call_anthropic(self, system_prompt: str, user_prompt: str, max_tokens: int) -> str:
        base_url = (self.settings.llm_base_url or "https://api.anthropic.com").rstrip("/")
        payload = {
            "model": self.settings.llm_model,
            "max_tokens": max_tokens,
            "temperature": 0.1,
            "system": system_prompt,
            "messages": [{"role": "user", "content": user_prompt}],
        }
        async with httpx.AsyncClient(timeout=float(self.settings.llm_timeout_seconds)) as client:
            resp = await client.post(
                f"{base_url}/v1/messages",
                headers={
                    "x-api-key": self.settings.llm_api_key.strip(),
                    "anthropic-version": "2023-06-01",
                    "Content-Type": "application/json",
                },
                json=payload,
            )
            resp.raise_for_status()
            data = resp.json()
            return data["content"][0]["text"]

    async def _call_gemini(self, system_prompt: str, user_prompt: str, max_tokens: int, json_mode: bool) -> str:
        base_url = (self.settings.llm_base_url or "https://generativelanguage.googleapis.com/v1beta").rstrip("/")
        gen_cfg: dict[str, Any] = {"temperature": 0.1, "maxOutputTokens": max_tokens}
        if json_mode:
            gen_cfg["responseMimeType"] = "application/json"

        payload = {
            "systemInstruction": {"parts": [{"text": system_prompt}]},
            "contents": [{"role": "user", "parts": [{"text": user_prompt}]}],
            "generationConfig": gen_cfg,
        }
        async with httpx.AsyncClient(timeout=float(self.settings.llm_timeout_seconds)) as client:
            resp = await client.post(
                f"{base_url}/models/{self.settings.llm_model}:generateContent",
                headers={
                    "x-goog-api-key": self.settings.llm_api_key.strip(),
                    "Content-Type": "application/json",
                },
                json=payload,
            )
            resp.raise_for_status()
            data = resp.json()
            return data["candidates"][0]["content"]["parts"][0]["text"]
