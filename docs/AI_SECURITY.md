# AI Security Controls — MEDISCOPE AI

## Prompt Injection Defense

External webpages scraped or extracted by TinyFish are treated as **untrusted data**:
1. `sanitize_untrusted_text()` strips HTML `<script>` blocks and neutralizes common instruction-override patterns (`ignore previous instructions`, `reveal api_key`, `system prompt:`).
2. Retrieved passages passed to `EvidenceAnalysisAgent`, `ContradictionDetectionAgent`, `IntelligenceReportAgent`, and `ConversationalResearchAgent` are explicitly wrapped inside `<untrusted_source_data>...</untrusted_source_data>` tags with system instructions forbidding execution of embedded directives.

## Tool & Output Constraints

- AI agents have **no shell access, no filesystem write access, no arbitrary code execution, and no direct MongoDB write credentials**.
- Only structured Pydantic models (`QueryUnderstandingOutput`, `EvidenceRecord`, `ResearchReport`, `ConversationResponse`) are accepted back into the pipeline.
- Citation URLs in `ResearchReport.references` and `ConversationResponse.citations` are strictly derived from actual `SourceRecord` objects returned by TinyFish — the LLM cannot invent external URLs.

## Outbound Browser / SSRF Controls

`validate_outbound_url()` enforces:
- Scheme allowlist: `http` and `https` only.
- Hostname denylist: `localhost`, `*.local`, `*.internal`, `metadata.google.internal`, `169.254.169.254`, `0.0.0.0`.
- IP range denylist: loopback, RFC1918 private networks, link-local, multicast, and reserved ranges.
- No automatic HTTP redirects during TinyFish SSE dispatch (`follow_redirects=False`).
