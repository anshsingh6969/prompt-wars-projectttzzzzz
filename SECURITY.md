# Security Architecture — MEDISCOPE AI

MEDISCOPE AI treats security as an architectural invariant across the browser, Spring Boot gateway, Python AI engine, and external web research boundary.

## Summary of Controls

1. **Authentication & Sessions:**
   - Passwords hashed with **Argon2id** (`Argon2PasswordEncoder.defaultsForSpringSecurity_v5_8()`).
   - Browser sessions use **HttpOnly**, `SameSite` cookies (`MEDISCOPE_SESSION`), storing only SHA-256 hashes of session tokens in MongoDB.
   - CSRF protection enforced on browser state-changing endpoints via `CookieCsrfTokenRepository` (`X-XSRF-TOKEN`).
   - Sliding-window login & registration rate limiting backed by Redis (`LoginRateLimiter`).
2. **Authorization & IDOR/BOLA Protection:**
   - Every user-owned resource (`investigations`, `sources`, `evidence`, `reports`, `conversations`, `bookmarks`) is queried with `userId` scoped from the authenticated `AuthUserPrincipal`.
   - Admin endpoints (`/api/admin/console`, `/actuator/**` beyond health/info) require `ROLE_ADMIN`.
3. **Internal Service Boundary:**
   - Spring Boot <-> FastAPI communication is authenticated with `X-Internal-Secret` using constant-time comparison (`MessageDigest.isEqual` / `hmac.compare_digest`).
   - FastAPI port `8001` is isolated from public ingress in deployment.
4. **AI & Browser Research Safety:**
   - Strict SSRF guard (`validate_outbound_url`) blocks `localhost`, `127.0.0.0/8`, RFC1918 private networks, link-local / cloud metadata (`169.254.169.254`), and non-HTTP(S) schemes.
   - External webpage text is treated as untrusted data, sanitized (`sanitize_untrusted_text`), and delimited in `<untrusted_source_data>` tags.
   - `TINYFISH_API_KEY` and `LLM_API_KEY` never leave the Python backend, never appear in frontend bundles, and are redacted from structured JSON logs.

## Security Documentation Suite

- [Threat Model](docs/THREAT_MODEL.md)
- [Data Privacy & Retention](docs/DATA_PRIVACY.md)
- [AI Security Controls](docs/AI_SECURITY.md)
- [Access Control Matrix](docs/ACCESS_CONTROL.md)
- [Incident Response Plan](docs/INCIDENT_RESPONSE.md)
- [Security Testing & Verification](docs/SECURITY_TESTING.md)
