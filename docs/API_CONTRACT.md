# MEDISCOPE AI — API Contract

## Public / Authenticated Spring Boot REST API (`/api/...`)

### Authentication (`/api/auth`)
- `GET /api/auth/csrf` — Issues `XSRF-TOKEN` cookie and returns `{ token }`.
- `POST /api/auth/register` — `{ email, password, displayName, affiliation? }` -> `201 UserProfileResponse` + sets HttpOnly `MEDISCOPE_SESSION`.
- `POST /api/auth/login` — `{ email, password }` -> `200 UserProfileResponse` + sets HttpOnly `MEDISCOPE_SESSION`.
- `POST /api/auth/logout` — Revokes active session and clears session cookie (`204`).
- `POST /api/auth/verify-email` — `{ token }` -> `200`.
- `POST /api/auth/password-reset/request` — `{ email }` -> `200`.

### Users (`/api/users`)
- `GET /api/users/me` — Returns current authenticated researcher profile.
- `PATCH /api/users/me` — Updates `displayName`, `affiliation`, and `preferences`.

### Investigations (`/api/investigations`)
- `GET /api/investigations` — Lists investigations owned by authenticated user.
- `POST /api/investigations` — `{ question, objectives?, mode, comparisonTargets? }` -> `201 InvestigationDocument`.
- `GET /api/investigations/{id}` — Returns owned investigation (`404` if unowned/missing).
- `DELETE /api/investigations/{id}` — Cascades deletion of owned investigation, sources, evidence, report, and conversations (`204`).
- `POST /api/investigations/{id}/cancel` — Marks `CANCELLED` and signals FastAPI/Celery cancellation.
- `POST /api/investigations/{id}/retry` — Clears stale child artifacts and re-queues investigation without duplicate reports.
- `GET /api/investigations/{id}/events` — SSE stream (`status`, `progress`, `completed`, `failed`).
- `GET /api/investigations/{id}/sources` — Lists retrieved external `SourceDocument` records.
- `GET /api/investigations/{id}/evidence` — Lists analyzed `EvidenceDocument` records.
- `GET /api/investigations/{id}/report` — Returns structured `ResearchReportDocument`.
- `GET /api/investigations/{id}/conversation` — Lists follow-up Q&A history.
- `POST /api/investigations/{id}/conversation` — `{ question }` -> grounded `ConversationDocument` reply.

### Evidence, Reports, Bookmarks
- `GET /api/evidence?classification=&q=` — Searches owned evidence across investigations.
- `GET /api/reports` — Lists owned generated reports.
- `GET /api/reports/{investigationId}/pdf` — Downloads ReportLab-generated PDF dossier (`application/pdf`).
- `GET /api/bookmarks` / `POST /api/bookmarks` / `DELETE /api/bookmarks/{id}` — Manages Knowledge Archive bookmarks.

### Security & Admin Console
- `GET /api/security/sessions` — Lists active sessions.
- `POST /api/security/sessions/revoke-others` — Revokes all sessions except current.
- `GET /api/security/events` — Lists recent user security audit events.
- `GET /api/security/export` — Exports all owned user data as JSON.
- `DELETE /api/security/account` — `{ confirmEmail }` permanently purges user and all owned data.
- `GET /api/admin/agents` — Lists the 7 AI agent roles and current investigation statuses.
- `GET /api/admin/console` — (`ROLE_ADMIN`) Live Spring Boot, Python, MongoDB, Redis, TinyFish, LLM, queue, and failure telemetry.

---

## Internal Service Contract (Spring Boot <-> Python FastAPI)

All internal calls require header `X-Internal-Secret: <INTERNAL_SERVICE_SECRET>`.

- `POST http://ai-engine:8001/internal/v1/research/dispatch` — Enqueues research job in Celery (`{ investigation_id, user_id, question, objectives, comparison_targets, mode, callback_url }`).
- `POST http://ai-engine:8001/internal/v1/research/cancel` — Signals cooperative cancellation via Redis + Celery revoke.
- `POST http://ai-engine:8001/internal/v1/conversation/ask` — Executes Conversational Research Agent grounded in collected sources.
- `POST http://ai-engine:8001/internal/v1/reports/pdf` — Generates ReportLab PDF bytes.
- `GET http://ai-engine:8001/internal/v1/telemetry` — Returns real TinyFish, LLM, worker, and queue metrics.
- `POST http://backend:8080/api/internal/investigations/{id}/progress` — Pushes live stage updates, sources, evidence, and final report to Spring Boot.
