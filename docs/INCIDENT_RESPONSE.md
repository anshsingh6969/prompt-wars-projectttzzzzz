# Incident Response Plan — MEDISCOPE AI

## 1. Secret Exposure (TinyFish Key, LLM Key, Session Secret, Internal Secret)

1. Immediately rotate the compromised credential in the secrets manager / environment configuration.
2. Restart `ai-engine`, `celery-worker`, and `backend` containers so old credentials are evicted from memory.
3. If `APP_SESSION_SECRET` or session integrity is suspect, revoke all records in `user_sessions` (`db.user_sessions.updateMany({}, {$set: {revoked: true}})`).
4. Review `audit_events` and reverse-proxy access logs for unauthorized access windows.

## 2. Account Compromise or Suspicious Auth Activity

1. User or administrator terminates sessions via `POST /api/security/sessions/revoke-others` or revokes user sessions in MongoDB.
2. Trigger password reset (`POST /api/auth/password-reset/request`) and audit recent `audit_events` for that `userId`.

## 3. Malicious External Source / SSRF / Prompt Injection Attempt

1. Inspect `ai-engine` structured JSON logs filtered by `investigation_id` and `correlation_id`.
2. Confirm `validate_outbound_url` blocked any non-public targets and confirm no sensitive keys appeared in logs or reports.
3. Cancel impacted active investigations via `POST /api/investigations/{id}/cancel`.
