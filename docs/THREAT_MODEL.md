# Threat Model — MEDISCOPE AI

## Assets & Trust Boundaries

| Asset | Owner | Sensitivity | Boundary |
|---|---|---|---|
| User Credentials & Session Hashes | Spring Boot / MongoDB | High | Server-side only; Argon2id + SHA-256 session hashes |
| `TINYFISH_API_KEY` & `LLM_API_KEY` | Python AI Engine | Critical | Backend env only; never sent to browser or logs |
| `INTERNAL_SERVICE_SECRET` | Spring Boot & FastAPI | Critical | Private backend network; constant-time check |
| User Investigations, Evidence, Reports | Spring Boot / MongoDB | Moderate | Enforced by `userId` ownership checks |
| External Biomedical Web Content | Untrusted Internet | Untrusted | Sanitized before analysis and LLM prompts |

## STRIDE Threat Analysis & Mitigations

- **Spoofing:** Mitigated by Argon2id password hashing, 256-bit random session tokens stored hashed in MongoDB, HttpOnly cookies, and login rate limiting (`LoginRateLimiter`).
- **Tampering:** Mitigated by CSRF tokens (`X-XSRF-TOKEN`), Bean Validation (`@Valid`), Pydantic v2 validation, and `X-Internal-Secret` authentication on callbacks.
- **Repudiation:** Mitigated by immutable `audit_events` logging with timestamps, user IDs, event types, and client IP addresses.
- **Information Disclosure:** Mitigated by global exception sanitization (no stack traces), JSON log redaction of secrets, strict IDOR/BOLA `userId` filtering, and private binding of FastAPI.
- **Denial of Service:** Mitigated by login rate limiting, TinyFish bounded concurrency (`Semaphore`), explicit HTTP/LLM timeouts, bounded retries, and Celery task time limits.
- **Elevation of Privilege / SSRF / Prompt Injection:** Mitigated by `ROLE_ADMIN` method security (`@PreAuthorize`), `validate_outbound_url` blocking private/loopback/metadata IPs, and `sanitize_untrusted_text` isolating external page text.
