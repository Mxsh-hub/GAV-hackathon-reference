# SAKHIFLOW / SUTRA — Full-Stack Platform

Voice-first Agentic AI Coordinator for women's Self-Help Groups (SHGs): a FastAPI + PostgreSQL 16 backend (integer-paise financial engines, OpenCV CIELAB/CLAHE image normalization, immutable hash-chained ledger, and Ollama → OpenRouter → Gemini → deterministic AI fallback) paired directly with a React + Vite PWA frontend.

### Architecture & Key Capabilities
- **Frontend (`src/`, Vite on `:3000`)**: Leader PWA (Quote Guard, Mid-Order Rescue, Day-2 QA, BOM Auditor & Quorum Payouts), WhatsApp Sandboxes, Multi-Agent Orchestration, and ONDC Seller Bridge. Connects directly to FastAPI at `http://localhost:8000` (with automatic offline fallback if unreachable).
- **Backend (`backend/`, FastAPI on `:8000`)**:
  - Core SakhiFlow APIs: `/health`, `/api/demo/reset`, `/api/orders/*`, `/api/rescue/*`, `/api/qa/*`, `/api/ledger/*`, `/api/payouts/*`
  - Webhooks & Voice Quorum: `/webhooks/whatsapp`, `/webhooks/ivr-dtmf`, `/api/speakerphone/consent`
  - SUTRA / ONDC / DB / AI-ML APIs: `/api/v1/whatsapp/*`, `/api/v1/ondc/*`, `/api/v1/db/*`, `/api/v1/aiml/*`

---

## 1. Full-Stack Quick Start (Docker Compose)

Docker Compose runs PostgreSQL 16 (`db`), the FastAPI backend (`api`), and the React/Vite PWA (`frontend`) together:

1. **Configure environment (optional for mock/offline mode):**
   ```bash
   cp .env.example .env
   ```
   Add `OPENROUTER_API_KEY` and/or `GEMINI_API_KEY` in `.env` if you want live cloud AI/vision/STT, or set `MOCK_MODE=true` for deterministic offline responses. (Compose starts cleanly even before `.env` is created.)

2. **Start the full stack:**
   ```bash
   docker compose up --build -d
   ```
   - `db` starts PostgreSQL 16 on port `5432`.
   - `api` waits for `db` health, runs `python scripts/seed_demo.py --if-empty`, and launches `uvicorn` on port `8000`.
   - `frontend` installs dependencies in an isolated container volume and starts Vite on port `3000`, connecting directly to the FastAPI backend at `http://localhost:8000`.

3. **Open the apps:**
   - **Frontend PWA:** http://localhost:3000
   - **Backend Health:** http://localhost:8000/health
   - **OpenAPI / Swagger Docs:** http://localhost:8000/docs

4. **Re-seed / reset demo data anytime:**
   ```bash
   docker compose exec api python scripts/seed_demo.py
   ```
   Or call `POST http://localhost:8000/api/demo/reset`.

---

## 2. Local Development (Without Full Docker)

### Backend + Database

1. **Create a Python environment and install dependencies:**
   ```bash
   python -m venv .venv
   # Windows PowerShell: .venv\Scripts\Activate.ps1
   # macOS/Linux: source .venv/bin/activate
   pip install -r requirements.txt
   ```

2. **Configure `.env`:**
   ```bash
   cp .env.example .env
   ```
   - **With PostgreSQL:** Start Postgres (e.g. `docker compose up -d db`) and keep the default `DATABASE_URL=postgresql+asyncpg://postgres:postgres@localhost:5432/sakhiflow`.
   - **Without PostgreSQL (SQLite fallback):** Set `DATABASE_URL=sqlite+aiosqlite:///./sakhiflow.db` in `.env`.

3. **Seed the database & demo assets:**
   ```bash
   python -m scripts.seed_demo --if-empty
   # Or force a clean reset:
   python -m scripts.seed_demo
   ```

4. **Start the FastAPI server:**
   ```bash
   uvicorn backend.main:app --reload --host 0.0.0.0 --port 8000
   ```

### Frontend (React + Vite PWA)

1. **Install Node dependencies and start Vite on port `3000`:**
   ```bash
   npm install   # or: bun install
   npm run dev
   ```
2. The frontend calls the FastAPI backend directly at `http://localhost:8000` by default (configurable via `VITE_BACKEND_API_URL`, `VITE_DATABASE_API_URL`, `VITE_AIML_API_URL`, and `VITE_WHATSAPP_WEBHOOK_URL` in `.env`).

---

## 3. Environment Variables

See [`.env.example`](.env.example) for the complete list:

| Variable | Purpose | Default |
|---|---|---|
| `VITE_BACKEND_API_URL` | FastAPI backend base URL | `http://localhost:8000` |
| `VITE_DATABASE_API_URL` | DB API base URL (defaults to `VITE_BACKEND_API_URL`) | `http://localhost:8000` |
| `VITE_AIML_API_URL` | AI/ML API base URL (defaults to `VITE_BACKEND_API_URL`) | `http://localhost:8000` |
| `VITE_WHATSAPP_WEBHOOK_URL` | WhatsApp webhook base URL (defaults to `VITE_BACKEND_API_URL`) | `http://localhost:8000` |
| `DATABASE_URL` | Async SQLAlchemy URL (`postgresql+asyncpg://...` or `sqlite+aiosqlite:///...`) | `postgresql+asyncpg://postgres:postgres@localhost:5432/sakhiflow` |
| `ALLOWED_ORIGINS` | Comma-separated CORS origins | `http://localhost:5173,http://localhost:3000,http://127.0.0.1:5173,http://127.0.0.1:3000` |
| `PUBLIC_BASE_URL` | Public base URL used for generated `/uploads/...` URLs | `http://localhost:8000` |
| `LOCAL_LLM_BASE_URL` | Local Ollama OpenAI-compatible endpoint (`host.docker.internal` in Compose) | `http://localhost:11434/v1` |
| `LOCAL_LLM_MODEL` | Primary local Ollama model | `sakhiflow` |
| `OPENROUTER_API_KEY` | OpenRouter cloud fallback API key | *(empty)* |
| `OPENROUTER_MODEL` | OpenRouter fallback model | `nvidia/nemotron-3.5-super-vl:free` |
| `GEMINI_API_KEY` | Google Gemini key for OCR, Voice STT, QA feedback, and embeddings | *(empty)* |
| `GEMINI_FLASH_MODEL` | Gemini model for multimodal vision/audio tasks | `gemini-2.5-flash` |
| `GEMINI_EMBED_MODEL` | Gemini model for RAG norm embeddings | `gemini-embedding-001` |
| `MOCK_MODE` | Force deterministic mock AI responses when `true` | `false` |
| `UPLOAD_DIR` | Directory for uploaded & demo assets | `./uploads` |

---

## 4. Database Seeding & Immutability Notes

- `backend/main.py` initializes tables via SQLAlchemy `Base.metadata.create_all` and installs the PostgreSQL `ledger_entries_immutable` trigger (`BEFORE UPDATE OR DELETE` on `ledger_entries`).
- `scripts/seed_demo.py` handles both SQLite and PostgreSQL safely (using `TRUNCATE ... RESTART IDENTITY CASCADE` on PostgreSQL across all 9 core/SUTRA tables—including `order_escrows` and `inbound_events`—so resetting demo data never collides with the append-only row trigger) and seeds:
  - 5 SHG members (`sunita`, `kavya`, `meena`, `priya`, `asha`)
  - Demo order `demo-500-tote` (500 tote bags, allocations, and initial cloth bill variance ledger entry)
  - Demo images under `$UPLOAD_DIR/demo/` (`golden_tote.png`, `day2_defect_tote.png`, `kaccha_cloth_bill_19500.png`)
- `GET /api/v1/db/crafts` auto-seeds the 3 GI craft records (`craft_records`) when empty.
- Pass `--if-empty` for idempotent container startup seeding without wiping existing data.

---

## 5. Verification & Tests

```bash
# Backend unit & HTTP workflow tests
python -m pytest -v

# Frontend typecheck, unit tests & production build
npm run lint
npm test
npm run build

# Infrastructure validation
docker compose config --quiet
python -m py_compile scripts/seed_demo.py
```

---

## 6. Deployment

- **`Dockerfile`**: Builds the Python 3.12 backend container on port `8000` with `PYTHONPATH=/app`.
- **`render.yaml`**: Configures the `sakhiflow-api` Docker web service with `/health` check and required production environment variables.

## Fine-Tuned QLoRA Model (sakhiflow-qlora)
- **Base Model:** Qwen/Qwen2.5-7B-Instruct (4-bit NF4 QLoRA, =16, lora_alpha=32, lora_dropout=0.05)
- **Training Dataset:** 2,500 Hindi/Hinglish SHG negotiation & operations rows (sakhiflow_train.jsonl, 200 validation rows)
- **Inference Routing:** Backend routes chat completions to the fine-tuned adapter via LOCAL_LLM_BASE_URL (OpenAI-compatible T4 GPU endpoint) with automatic OpenRouter cloud fallback.
- **Artifacts:** See ml/sakhiflow-qwen-lora/adapter_config.json, ml/sakhiflow-qwen-lora/MODEL_CARD.md, and ml/.
