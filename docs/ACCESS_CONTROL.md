# Access Control Matrix — MEDISCOPE AI

## Roles

- `ROLE_RESEARCHER`: Standard authenticated user. Full ownership access to their own investigations, sources, evidence, reports, bookmarks, conversations, sessions, and data export/deletion.
- `ROLE_ADMIN`: Authorized operator. Retains all researcher capabilities plus read access to `/api/admin/console` and `/actuator/**` operational telemetry.
- `INTERNAL_SERVICE`: Authenticated service-to-service caller presenting valid `X-Internal-Secret` via constant-time verification.

## Endpoint Authorization Rules

| Resource / Route | Unauthenticated | `ROLE_RESEARCHER` | `ROLE_ADMIN` | Internal Secret |
|---|---|---|---|---|
| `/api/auth/register`, `/login`, `/csrf` | Allowed (Rate-limited) | Allowed | Allowed | N/A |
| `/api/users/me` | 401 | Own record | Own record | N/A |
| `/api/investigations/**` | 401 | Owner only (`userId` match) | Owner only (`userId` match) | N/A |
| `/api/evidence`, `/api/reports/**`, `/api/bookmarks/**` | 401 | Owner only | Owner only | N/A |
| `/api/security/**` | 401 | Own sessions/events/export | Own sessions/events/export | N/A |
| `/api/admin/console` | 401 | 403 Forbidden | Allowed | N/A |
| `/api/internal/investigations/{id}/progress` | 401 | 401 | 401 | Allowed |
| FastAPI `/internal/v1/**` | 401 | 401 | 401 | Allowed |
