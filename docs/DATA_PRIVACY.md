# Data Privacy & Retention — MEDISCOPE AI

## Scope Boundary: Non-Clinical Research Data Only

- MEDISCOPE AI is restricted to **general biomedical and scientific literature research**.
- The platform does **not** request, collect, store, or process personal health information (PHI), patient medical records, insurance identifiers, or hospital EHR data.
- Users are presented with persistent disclaimers stating that summaries are not medical advice or clinical diagnoses.

## Data Collected

1. **Account Profile:** Email address, display name, optional institutional affiliation, Argon2id password hash, UI preferences.
2. **Security Metadata:** Session token hashes (SHA-256), IP address, truncated User-Agent, audit timestamps.
3. **Research Artifacts:** User-submitted research questions, retrieved public URLs/abstracts, structured evidence records, generated reports, bookmarks, and investigation Q&A messages.

## User Rights & Controls

- **Data Export:** Authenticated users can export all owned records in JSON format via `GET /api/security/export` (accessible in the Security Center).
- **Selective Deletion:** Users can delete individual investigations (`DELETE /api/investigations/{id}`), cascading across sources, evidence, reports, and conversations.
- **Full Account Deletion:** Users can permanently purge their account and all associated records (`DELETE /api/security/account`) with email confirmation.
- **Retention:** Expired or revoked sessions and temporary rate-limit keys expire automatically; user investigations persist until deleted by the owner.
