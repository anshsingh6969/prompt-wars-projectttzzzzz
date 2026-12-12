# Security Testing & Verification — MEDISCOPE AI

Reference baselines: **OWASP Top 10 (2021)**, **OWASP API Security Top 10 (2023)**, and **OWASP ASVS Level 2** (targets for verification — no formal third-party compliance certification is claimed without independent audit).

## Automated Security Test Coverage

| Control Area | Verification Location | What Is Tested |
|---|---|---|
| Broken Object Level Auth (API1:2023 / IDOR) | `MediscopeBackendTests.enforcesOwnershipAndBlocksIdorOnInvestigationGet` | Cross-user investigation lookup returns 404 |
| Broken Authentication (API2:2023) | `MediscopeBackendTests.rejectsUnauthenticatedAccessToInvestigations` | Unauthenticated `/api/investigations` returns 401 |
| Broken Function Level Auth (API5:2023) | `MediscopeBackendTests.blocksResearcherFromAdminScienceConsole` | `ROLE_RESEARCHER` receives 403 on `/api/admin/console` |
| Input Validation | `MediscopeBackendTests.validatesInvestigationCreationPayload` | Invalid short queries return 400 |
| Internal Boundary Auth | `MediscopeBackendTests.internalCallbackRejectsInvalidSecretAndAcceptsValidSecret` & `test_internal_fastapi_auth_guard` | Missing/invalid `X-Internal-Secret` returns 401 |
| SSRF Protection (API7:2023) | `test_ssrf_url_validation_blocks_internal_and_allows_public` & `test_tinyfish_blocks_private_urls_even_with_key` | Blocks `127.0.0.1`, `169.254.169.254`, `10.0.0.5`, `192.168.1.10`, `file://`, `localhost` |
| Prompt Injection Sanitization | `test_prompt_injection_sanitization` | Neutralizes `<script>` and instruction-override directives |
| Secret Hygiene | `test_tinyfish_requires_api_key` + JSON log redaction | Fails safely when key missing; redacts key patterns in logs |
