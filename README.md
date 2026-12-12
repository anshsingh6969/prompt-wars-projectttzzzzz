# MEDISCOPE AI — Science Kingdom Edition

> **"Rebuilding medical knowledge, one discovery at a time."**

MEDISCOPE AI is a full-stack, AI-powered biomedical research intelligence platform combining real external web research (**TinyFish Web Agent SSE API**), multi-agent evidence analysis, cross-study contradiction detection, citation-locked report generation (**ReportLab PDF** + interactive web dossiers), and grounded conversational follow-ups.

---

## 1. Architecture Overview

```
React + TypeScript + Vite (5173)
        │  HttpOnly Session Cookie + X-XSRF-TOKEN + SSE
        ▼
Spring Boot 3.x Core Backend (Java 21, Port 8080)
  ├── Auth (Argon2id, HttpOnly Sessions, CSRF, Rate Limiter)
  ├── Ownership & IDOR Enforcement (MongoDB)
  ├── SSE Telemetry Hub (/api/investigations/{id}/events)
  └── Authenticated Internal Gateway (X-Internal-Secret)
        │
        ▼
Python FastAPI AI Research Engine (Python 3.11+, Port 8001)
  ├── Celery + Redis Async Job Queue
  ├── 7-Agent Modular Research Pipeline
  ├── TinyFish Web Agent SSE Client (POST /v1/automation/run-sse)
  ├── Configurable LLM Provider (OpenAI / Anthropic / Gemini / Compatible)
  └── ReportLab PDF Generator
```

---

## 2. Technology Stack

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, Lucide Icons, Recharts, Vitest + Testing Library
- **Core Backend:** Java 21, Spring Boot 3.4, Spring Security (Argon2id + HttpOnly Sessions + CSRF), Spring Data MongoDB, Spring Data Redis, Spring Boot Actuator, Micrometer Prometheus, SSE
- **AI Research Engine:** Python 3.11+, FastAPI, Pydantic v2, Celery, Redis, HTTPX, ReportLab, Pytest + Respx
- **Data & Infrastructure:** MongoDB 7, Redis 7, Docker, Docker Compose

---

## 3. Prerequisites

- **Docker & Docker Compose** (recommended for full-stack local execution), OR:
  - Node.js 20+ & npm
  - Java 21 JDK & Apache Maven 3.9+
  - Python 3.11+
  - MongoDB 7 & Redis 7
- **TinyFish API Key** (`TINYFISH_API_KEY`) for live web research execution
- **LLM API Key** (`LLM_API_KEY`, optional enhancement; deterministic structured fallback works when unconfigured, while TinyFish remains mandatory for live retrieval)

---

## 4. Environment Setup

1. Copy the environment template:
   ```bash
   cp .env.example .env
   ```
2. Edit `.env` and configure:
   - `APP_SESSION_SECRET` (64+ random characters)
   - `INTERNAL_SERVICE_SECRET` (shared secret between Spring Boot and FastAPI)
   - `TINYFISH_API_KEY` (required for live TinyFish web research)
   - `LLM_PROVIDER` (`openai`, `anthropic`, `gemini`, or `openai_compatible`), `LLM_MODEL`, and `LLM_API_KEY`

### TinyFish Configuration
- Endpoint: `https://agent.tinyfish.ai/v1/automation/run-sse`
- Auth header: `X-API-Key: ${TINYFISH_API_KEY}`
- Owned exclusively by the Python AI Research Engine (`ai-engine/app/integrations/tinyfish_client.py`). Never exposed to React or browser storage.

### Database Setup
- MongoDB indexes are automatically initialized via `infrastructure/docker/mongo-init.js` and Spring Data `@Indexed`/`@CompoundIndex` definitions.

---

## 5. Running Instructions

### Option A: Docker Compose (Full Stack)
```bash
docker compose --env-file .env up --build
```
- Frontend: http://localhost:5173
- Spring Boot API: http://localhost:8080
- Actuator Health: http://localhost:8080/actuator/health
- AI Engine (internal): http://127.0.0.1:8001/health

### Option B: Local Services
1. **MongoDB & Redis:** Start local `mongod` on `27017` and `redis-server` on `6379`.
2. **AI Engine & Celery Worker:**
   ```bash
   cd ai-engine
   pip install -r requirements.txt
   uvicorn app.main:app --host 0.0.0.0 --port 8001
   # In another terminal:
   celery -A app.workers.celery_app worker --loglevel=info --concurrency=2
   ```
3. **Spring Boot Backend:**
   ```bash
   cd backend/springboot-app
   mvn spring-boot:run
   ```
4. **Frontend:**
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

---

## 6. Testing Instructions

- **Frontend:**
  ```bash
  cd frontend && npm run build && npm test
  ```
- **Spring Boot:**
  ```bash
  cd backend/springboot-app && mvn test
  ```
- **Python AI Engine (Unit & Mocked SSE):**
  ```bash
  cd ai-engine && pytest
  ```
- **Live TinyFish Integration Test (requires `TINYFISH_API_KEY`):**
  ```bash
  cd ai-engine && pytest -m integration
  ```

---

## 7. Deployment Instructions

- Set `APP_ENV=production`, `APP_COOKIE_SECURE=true`, `APP_COOKIE_SAME_SITE=Strict` (or `Lax` if cross-subdomain) behind a TLS-terminating reverse proxy (Nginx / Caddy / Cloud ALB).
- Bind `ai-engine` only on the private VPC/Docker network (never expose port `8001` publicly).
- Rotate `APP_SESSION_SECRET` and `INTERNAL_SERVICE_SECRET` via secrets management.

---

## 8. Known Limitations & Scope Boundaries

- General medical and scientific research only — does not store patient records, diagnose, or prescribe.
- Live external web retrieval requires a valid `TINYFISH_API_KEY`; without it, investigations fail honestly with a clear configuration message rather than fabricating sources.
- Extraction depth depends on public accessibility of target pages (paywalled full-text articles yield abstract/metadata only).

---

## 9. Implementation Checklist

- [x] Monorepo structure (`frontend/`, `backend/springboot-app/`, `ai-engine/`, `infrastructure/`, `docs/`)
- [x] Science Kingdom UI (`#101819`, `#19352F`, `#A8D96C`, `#53D4DE`, `#D8D2B5`, `#E8A64D`), landing page, original anime scientist portraits, Discovery Reactor
- [x] All 7 workspace views + protected Admin Science Console
- [x] Spring Boot auth (Argon2id, HttpOnly cookies, CSRF, rate limiting), IDOR ownership checks, SSE hub, Actuator/Micrometer
- [x] Python FastAPI + Celery + Redis pipeline + 7 AI agents + ReportLab PDF export
- [x] Genuine TinyFish SSE integration + SSRF validation + prompt-injection sanitization
- [x] Configurable LLM provider abstraction (`openai`, `anthropic`, `gemini`, `openai_compatible`)
- [x] Security & API documentation (`SECURITY.md`, `docs/*`)
- [x] Automated tests across frontend, Spring Boot, and Python AI engine
