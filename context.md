# Project Context & Specification

## 1. Objective & Scope
- **Project:** **SakhiFlow** (Agentic AI Track).
- **Core Goal:** Build a voice-first Agentic AI operations and financial-accountability coordinator for Indian Women's Self-Help Groups (SHGs, 10–15 home-based members) fulfilling bulk orders (garments, food, crafts).
- **Core Problems Solved:**
  1. 30–40% underpricing caused by omitting labour hours, material wastage (8%), household overheads (power/LPG), and leader effort.
  2. Verbal work-splitting chaos and undetected mid-order delays when members face household/caregiving emergencies.
  3. Day-9 full-batch quality rejections caused by verbal specification drift across 15 homes.
  4. Opaque manual notebooks, cash/*kaccha* bill disputes, and payout mistrust among low-literacy members.
- **Target Deliverables (Hackathon MVP — 8–12 hrs for 3–4 devs):**
  1. **Zero-App Member Interface:** WhatsApp Voice Notes + Interactive Buttons (`1`/`2`), plus a frontend Keypad IVR / **Meeting Speakerphone Mode** fallback for zero-phone/keypad-phone members.
  2. **Lightweight Leader PWA:** 4-screen mobile-first web app (*New Order & FairPrice*, *Live Batch & Rescue*, *BOM Ledger*, *Voice Quorum & Payout*).
  3. **Agentic Backend:** Hosted Frontier LLM API + Supabase `pgvector` RAG + Deterministic Python Tool Calling across 4 core agentic engines.
  4. **LokOS Companion Export:** Post-quorum UPI Batch Payout Sheet + LokOS-compatible financial summary voucher (JSON/PDF).
  5. **Pitch Deck (Completed):** 8-slide concise SIH 2026 deck (`SakhiFlow_InoYuva_SIH2026_Concise.pptx` via `generate_sakhiflow_ppt.py`).
- **Hard Success Criteria (Problem Brief Boundary & Live Demo Flow):**
  - Every member—regardless of literacy or smartphone ownership—can **see and hear her own personalized 30-second regional-language earnings record**.
  - **Hard Payout Lock:** Payouts remain `LOCKED` until the configured group quorum (default: 100% of participating members) confirms by voice/button; any member flagging a question (`2`) pauses payout immediately.
  - **4-Minute Live Demo Story (500 Cotton Bags, 15 Women):** (1) Catch 32% underpriced ₹27,000 offer → generate ₹39,500 counter-quote; (2) Sunita sends regional Hindi/Kannada voice note (*"only 15/40 bags"*) → Agent autonomously negotiates `+15` (Kavya) and `+10` (Meena) via WhatsApp voice + cloth swap → 1-tap Leader approval; (3) Log ₹19,500 cash cloth *kaccha* bill → Agent catches +77% BOM unit-cost spike and attaches Leader's 10-sec voice explanation immutably; (4) All members hear 30-sec audio statements → Press `2` pauses → resolution → Press `1` hits 15/15 quorum → unlocks UPI Batch Sheet + LokOS export.

---

## 2. Tech Stack & Environment
- **Backend & Agent Orchestration:**
  - Python `3.11+`, `fastapi`, `uvicorn`, `pydantic>=2.0`, `httpx`
  - `langgraph` + `langchain-core` (or `openai` / `google-genai` SDK with OpenAI-compatible client for drop-in model switching)
  - `ffmpeg` (system binary required for `audio/ogg; codecs=opus` conversion)
- **AI & Voice Layer:**
  - **Primary Hackathon LLM (Hosted Frontier + Multimodal):** `gemini-2.5-flash` (primary: sub-2s latency, native photo/audio ingestion for *kaccha* bills & Day-2 QA, strict JSON tool calling) or `gpt-4o`.
  - **Embeddings (for RAG):** `text-embedding-004` (Gemini, 768-dim) or `text-embedding-3-small` (OpenAI, 1536-dim).
  - **Indian Regional Voice (STT/TTS):** **Sarvam AI API** (`saaras` STT + `bulbul` TTS, 11–22 Indian languages, handles code-mixed Hinglish/Kanglish) or **BHASHINI API**.
  - **Optional Sovereign Local Swap (Post-MVP / Offline Fallback):** Local Qwen 27B + QLoRA served via `vLLM` at `http://localhost:8000/v1` (requires 24GB+ VRAM GPU, e.g., RTX 4090/A10G).
- **Database, RAG & Realtime:**
  - **Supabase** (`PostgreSQL` + `pgvector` extension + `Supabase Storage` for voice notes/bill photos + `Supabase Realtime` for live PWA updates).
- **Messaging & Tunneling:**
  - **WhatsApp:** **Twilio WhatsApp Sandbox** (recommended for 5-min hackathon setup) OR **Meta WhatsApp Cloud API**.
  - **Local Webhook Exposure:** Cloudflare Tunnel (`cloudflared tunnel --url http://localhost:8080`).
- **Frontend (Leader PWA):**
  - `Next.js` (App Router) / `React` + `Tailwind CSS` + `@supabase/supabase-js` (deployed on Vercel or local `:3000`).
- **Presentation Generator (Already Available):**
  - Python packages: `python-pptx`, `matplotlib`, `numpy`, `pillow`.
- **Required `.env` Keys (Names Only):**
  ```env
  # LLM & Embeddings (Hosted Frontier Primary)
  LLM_PROVIDER=gemini
  GEMINI_API_KEY=
  OPENAI_API_KEY=
  # Optional Local vLLM Override
  LOCAL_LLM_BASE_URL=http://localhost:8000/v1
  LOCAL_LLM_MODEL=sakhiflow

  # Indian Voice AI
  SARVAM_API_KEY=
  BHASHINI_API_KEY=

  # Supabase (DB + pgvector RAG + Storage)
  SUPABASE_URL=
  SUPABASE_SERVICE_ROLE_KEY=
  NEXT_PUBLIC_SUPABASE_URL=
  NEXT_PUBLIC_SUPABASE_ANON_KEY=

  # WhatsApp (Twilio Sandbox Primary OR Meta Cloud API)
  WHATSAPP_PROVIDER=twilio
  TWILIO_ACCOUNT_SID=
  TWILIO_AUTH_TOKEN=
  TWILIO_WHATSAPP_NUMBER=
  META_WA_TOKEN=
  META_WA_PHONE_NUMBER_ID=
  META_WA_VERIFY_TOKEN=

  # App Config
  PUBLIC_BASE_URL=
  PORT=8080
  ```

---

## 3. Architecture & Data Flow

### End-to-End Pipeline (WhatsApp ↔ RAG ↔ Frontier Tool-Calling ↔ Ledger)
```text
[SHG Member / Leader on WhatsApp]
   │  (Regional Voice Note .ogg / Photo / Button Tap '1' or '2')
   ▼
[Twilio WhatsApp Sandbox / Meta Cloud API]
   │  (HTTPS POST via `cloudflared tunnel --url http://localhost:8080`)
   ▼
[FastAPI Webhook :8080] ──► Immediate HTTP 200 OK (<200ms)
   │  (Enqueues into FastAPI BackgroundTasks / Async Worker)
   ▼
[1. Input Normalization]
   • Lookup sender phone in `members` → resolve `(shg_id, member_id, role, language)`
   • Voice (.ogg) → Download → Sarvam AI STT (or Gemini native audio) → Transcript
   • Photo (Kaccha bill / Day-2 sample) → Upload to Supabase Storage → Pass URL/bytes to Multimodal LLM
   ▼
[2. Supabase pgvector RAG Retrieval]
   • Query `match_rag_knowledge(query_embedding, shg_id, match_count=4)`
   • Retrieves: BOM cost norms (e.g., cloth ₹/bag, 8% waste), state min wages,
     SHG rules (6% Leader Fee, 70/30 rework split, >20% BOM variance rule)
   ▼
[3. LangGraph / Frontier Agent Orchestrator (Gemini 2.5 Flash)]
   • System Prompt ("Sakhi Didi" persona: max 2-3 short spoken sentences, respectful tone)
   • Context = Active Order State + RAG Chunks + User Message
   • Selects & executes Deterministic Python Tools (4 Core Engines)
   ▼
[4. Supabase PostgreSQL + Realtime]
   • Append-only `ledger_entries` (DB trigger blocks UPDATE/DELETE)
   • LangGraph checkpoint persists multi-turn states (`AWAITING_PEER_CONSENT`, `LOCKED`, `PAUSED_DISPUTE`)
   • Supabase Realtime pushes live updates to 4-screen Leader PWA
   ▼
[5. Voice Output & WhatsApp Delivery]
   • Sarvam AI TTS (regional language) → `reply.wav`
   • `ffmpeg -y -i reply.wav -c:a libopus -b:a 24k reply.ogg`
   • Upload `.ogg` (`audio/ogg; codecs=opus`) → Send native WhatsApp Voice Note + Action Buttons
```

### Target Repository Structure
```text
sakhiflow/
├── CONTEXT.md
├── backend/
│   ├── main.py                  # FastAPI app, POST /webhook/whatsapp, REST endpoints for PWA
│   ├── config.py                # Env loading & OpenAI/Gemini/vLLM client factory
│   ├── db.py                    # Supabase client & helper queries
│   ├── rag.py                   # Embedding generation, RAG ingestion & pgvector retrieval
│   ├── voice.py                 # Sarvam STT/TTS + ffmpeg opus conversion
│   ├── whatsapp.py              # Twilio/Meta media download, voice note & button sender
│   ├── tools/
│   │   ├── costing.py           # Engine 1: Deterministic FairPrice + negotiation quote
│   │   ├── rescue.py            # Engine 2: Delay logging, peer matching, cloth/work swap
│   │   ├── quality.py           # Engine 3: Day-2 First-2-Pieces check + 70/30 rework split
│   │   └── ledger_quorum.py     # Engine 4: BOM unit-economics audit, quorum lock, LokOS export
│   ├── agent/
│   │   ├── graph.py             # LangGraph orchestrator + tool router + state persistence
│   │   └── prompts.py           # Regional "Sakhi Didi" persona & strict tool-use prompts
│   └── seed/
│       ├── schema.sql           # Supabase DDL + pgvector + append-only ledger trigger
│       ├── seed_data.py         # Lakshmi SHG (5-15 members, Order #104)
│       └── seed_rag.py          # Ingest BOM norms, state min wages & SHG rules into pgvector
├── frontend/                    # Next.js + Tailwind Leader PWA (4 screens + Speakerphone Mode)
│   └── src/app/
│       ├── page.tsx             # Live Batch & Mid-Order Rescue Approvals
│       ├── costing/page.tsx     # New Order & FairPrice Counter-Quote
│       ├── ledger/page.tsx      # BOM Sanity Ledger + Audio Explanations
│       └── payout/page.tsx      # Collective Voice Quorum + Speakerphone Mode + LokOS Export
└── deck/
    └── generate_sakhiflow_ppt.py
```

---

## 4. Schemas, Contracts & Key Implementations

### A. Supabase PostgreSQL + `pgvector` Schema (`backend/seed/schema.sql`)
```sql
CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE shg_groups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  state TEXT NOT NULL DEFAULT 'Karnataka',
  default_language TEXT NOT NULL DEFAULT 'hi-IN',
  leader_fee_pct NUMERIC(5,2) NOT NULL DEFAULT 6.00,
  rework_maker_pct NUMERIC(5,2) NOT NULL DEFAULT 70.00,
  quorum_pct NUMERIC(5,2) NOT NULL DEFAULT 100.00,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shg_id UUID REFERENCES shg_groups(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  phone TEXT UNIQUE NOT NULL, -- E.164 format e.g. +9198xxxxxxxx
  role TEXT NOT NULL CHECK (role IN ('leader', 'member', 'quality_didi')),
  language TEXT NOT NULL DEFAULT 'hi-IN',
  access_tier TEXT NOT NULL DEFAULT 'whatsapp' CHECK (access_tier IN ('whatsapp', 'ivr_keypad', 'speakerphone')),
  daily_capacity INT NOT NULL DEFAULT 5,
  active BOOLEAN DEFAULT true
);

CREATE TABLE orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shg_id UUID REFERENCES shg_groups(id),
  order_code TEXT UNIQUE NOT NULL, -- e.g. SHG-104
  product_name TEXT NOT NULL,
  total_qty INT NOT NULL,
  buyer_offer_inr NUMERIC(12,2),
  agreed_price_inr NUMERIC(12,2),
  piece_rate_inr NUMERIC(10,2) NOT NULL,
  bom_material_per_unit NUMERIC(10,2) NOT NULL, -- e.g. 22.00 INR cloth/bag
  cloth_meters_per_unit NUMERIC(6,3) DEFAULT 0.400,
  deadline DATE NOT NULL,
  status TEXT NOT NULL DEFAULT 'costing' CHECK (status IN ('costing','active','qa_review','payout_locked','completed')),
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID REFERENCES orders(id) ON DELETE CASCADE,
  member_id UUID REFERENCES members(id),
  assigned_qty INT NOT NULL,
  completed_qty INT NOT NULL DEFAULT 0,
  approved_qty INT NOT NULL DEFAULT 0,
  rework_maker_qty INT NOT NULL DEFAULT 0,   -- credited at 70% piece rate
  rework_fixer_qty INT NOT NULL DEFAULT 0,   -- credited at 30% piece rate
  raw_material_issued NUMERIC(10,2) DEFAULT 0,
  advance_paid_inr NUMERIC(10,2) DEFAULT 0,
  first_two_qa_status TEXT DEFAULT 'pending' CHECK (first_two_qa_status IN ('pending','submitted','approved','rework')),
  first_two_photo_url TEXT,
  UNIQUE(order_id, member_id)
);

-- APPEND-ONLY FINANCIAL LEDGER
CREATE TABLE ledger_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID REFERENCES orders(id),
  entry_type TEXT NOT NULL CHECK (entry_type IN ('income','expense','adjustment','advance')),
  category TEXT NOT NULL, -- e.g. cloth, thread, transport, packaging
  amount_inr NUMERIC(12,2) NOT NULL,
  recorded_by UUID REFERENCES members(id),
  bom_anomaly_flag BOOLEAN DEFAULT false,
  bom_variance_pct NUMERIC(6,2),
  receipt_photo_url TEXT,
  voice_note_url TEXT, -- mandatory audio explanation on anomalies/adjustments
  parent_entry_id UUID REFERENCES ledger_entries(id), -- for append-only corrections
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE OR REPLACE FUNCTION prevent_ledger_mutation() RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION 'ledger_entries is append-only; insert an adjustment entry with parent_entry_id instead';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_ledger_immutable
BEFORE UPDATE OR DELETE ON ledger_entries
FOR EACH ROW EXECUTE FUNCTION prevent_ledger_mutation();

CREATE TABLE payout_batches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID UNIQUE REFERENCES orders(id),
  gross_income_inr NUMERIC(12,2) NOT NULL,
  total_expenses_inr NUMERIC(12,2) NOT NULL,
  leader_fee_inr NUMERIC(12,2) NOT NULL,
  group_savings_inr NUMERIC(12,2) NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'LOCKED' CHECK (status IN ('LOCKED','PAUSED_DISPUTE','UNLOCKED','DISBURSED')),
  unlocked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE payout_approvals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  batch_id UUID REFERENCES payout_batches(id) ON DELETE CASCADE,
  member_id UUID REFERENCES members(id),
  net_payable_inr NUMERIC(12,2) NOT NULL,
  audio_statement_url TEXT,
  decision TEXT NOT NULL DEFAULT 'pending' CHECK (decision IN ('pending','approved','disputed')),
  dispute_voice_url TEXT,
  decided_at TIMESTAMPTZ,
  UNIQUE(batch_id, member_id)
);

-- RAG KNOWLEDGE BASE (BOM norms, min wages, SHG constitution)
CREATE TABLE rag_knowledge (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shg_id UUID REFERENCES shg_groups(id), -- NULL for global India/state benchmarks
  doc_type TEXT NOT NULL CHECK (doc_type IN ('bom_norm','min_wage','shg_rule','qa_standard','past_order')),
  content TEXT NOT NULL,
  metadata JSONB DEFAULT '{}'::jsonb,
  embedding VECTOR(768) -- 768 for Gemini text-embedding-004 (use 1536 for OpenAI)
);

CREATE INDEX idx_rag_embedding ON rag_knowledge USING ivfflat (embedding vector_cosine_ops) WITH (lists = 20);

CREATE OR REPLACE FUNCTION match_rag_knowledge(
  query_embedding VECTOR(768),
  filter_shg_id UUID,
  match_count INT DEFAULT 4
) RETURNS TABLE (id UUID, doc_type TEXT, content TEXT, metadata JSONB, similarity FLOAT)
LANGUAGE sql STABLE AS $$
  SELECT rk.id, rk.doc_type, rk.content, rk.metadata,
         1 - (rk.embedding <=> query_embedding) AS similarity
  FROM rag_knowledge rk
  WHERE rk.shg_id IS NULL OR rk.shg_id = filter_shg_id
  ORDER BY rk.embedding <=> query_embedding
  LIMIT match_count;
$$;
```

### B. Deterministic Agent Tool Contracts (4 Core Engines)
All financial calculations MUST execute inside these Python tools (never inside LLM text generation):

1. **Engine 1 — `calculate_true_cost`**
   - **Input JSON:** `{"qty": 500, "material_per_unit": 38.0, "stitch_mins_per_unit": 40, "hourly_wage_floor": 75.0, "waste_pct": 8.0, "overhead_per_unit": 5.0, "transport_inr": 800.0, "leader_fee_pct": 6.0, "target_margin_pct": 15.0, "buyer_offer_inr": 27000.0}`
   - **Deterministic Output JSON:** `{"material_with_waste_inr": 20520, "labour_inr": 25000, "overhead_and_transport_inr": 3300, "leader_fee_inr": ..., "true_floor_price_inr": 39500, "recommended_piece_rate_inr": 22, "loss_at_buyer_offer_inr": -12500, "underpricing_flag": true}`
2. **Engine 2 — Mid-Order Rescue Tools**
   - `report_member_delay(order_id, member_id, new_promised_qty, reason)` → computes `deficit_qty` & `spare_material` (e.g., `25 bags`, `10m cloth`).
   - `find_available_peers(order_id, needed_qty)` → queries members ahead of schedule with remaining capacity.
   - `send_peer_whatsapp_offer(order_id, target_member_id, extra_qty, piece_rate_inr)` → sends regional voice note + `[Yes / No]` buttons; sets thread state `AWAITING_PEER_CONSENT`.
   - `record_peer_acceptance(order_id, member_id, accepted_qty)` → decrements `deficit_qty`; when `0`, pushes 1-tap rebalancing approval card (including cloth transfer instructions) to Leader.
3. **Engine 3 — Quality & Rework Tools**
   - `submit_first_two_sample(order_id, member_id, photo_url, vision_findings)` → notifies Quality Didi / Leader with `[Approve]` / `[Request Rework]`.
   - `log_rework_split(order_id, maker_member_id, fixer_member_id, qty)` → credits maker `70%` (`rework_maker_qty`) and fixer `30%` (`rework_fixer_qty`) per `shg_groups.rework_maker_pct`.
4. **Engine 4 — BOM Audit & Collective Quorum Tools**
   - `audit_bom_expense(order_id, category, amount_inr, receipt_photo_url=None)` → compares cumulative category spend/unit against `orders.bom_material_per_unit` (and RAG norms); if `variance_pct > 20%`, sets `bom_anomaly_flag=true` and requests a 10-second leader voice explanation attached to `ledger_entries.voice_note_url`.
   - `initiate_voice_payout_quorum(order_id)` → deterministically computes each woman's `net_payable_inr = (approved_qty * piece_rate) + (rework_maker_qty * piece_rate * 0.7) + (rework_fixer_qty * piece_rate * 0.3) - advance_paid_inr`; writes `payout_batches(status='LOCKED')`; generates 30-sec regional TTS `.ogg` for every woman; sends WhatsApp voice + `[1 - Approve]` / `[2 - Question]`.
   - `record_quorum_vote(batch_id, member_id, decision, dispute_voice_url=None)` → if `decision == 'disputed'`, flips batch to `PAUSED_DISPUTE` and notifies Leader; if `approved_count / total_members * 100 >= quorum_pct`, flips batch to `UNLOCKED` and generates UPI Batch CSV + LokOS JSON voucher.

### C. Core API Routes & Commands
- **FastAPI Endpoints (`backend/main.py`):**
  - `POST /webhook/whatsapp` — Verifies Twilio/Meta payload, immediately returns `200 OK`, dispatches async handler via `BackgroundTasks`.
  - `GET /webhook/whatsapp` — Meta Webhook verification challenge (`hub.verify_token`).
  - `POST /api/orders/{order_id}/approve-rebalance` — Leader 1-tap approval of autonomous rescue plan.
  - `POST /api/orders/{order_id}/initiate-payout` — Triggers Engine 4 quorum lock + audio statement generation.
  - `GET /api/payouts/{batch_id}/speakerphone` — Returns ordered list of member names, net ₹, and `.ogg`/`.wav` audio URLs for weekly Meeting Speakerphone Mode.
  - `GET /api/payouts/{batch_id}/export-lokos` — Only succeeds when `status == 'UNLOCKED'`; returns UPI payout sheet + LokOS voucher JSON.
- **Audio Conversion Command (Mandatory for Playable WhatsApp Voice Bubbles):**
  ```bash
  ffmpeg -y -i reply.wav -c:a libopus -b:a 24k reply.ogg
  ```
- **Local Tunnel Command:**
  ```bash
  cloudflared tunnel --url http://localhost:8080
  ```
- **Optional Local Qwen vLLM Command (If Swapping Frontier API for Sovereign Local Model):**
  ```bash
  vllm serve ./your-qwen-27b-merged-or-base \
    --enable-lora --lora-modules sakhiflow=./your-qlora-adapter \
    --enable-auto-tool-choice --tool-call-parser hermes \
    --quantization bitsandbytes --max-model-len 8192 --port 8000
  ```

---

## 5. Hard Constraints & Rejected Approaches
- **No Member App Required (Zero-App Rule):** Only ~35% of Indian women own smartphones (26% rural female internet; GSMA) and ~30% of rural women are non-literate (70.3% literacy; PLFS 2025). Never require members to download an app, type English, or navigate dashboards. Voice/WhatsApp + Speakerphone Mode MUST be in Phase 1 MVP.
- **No Slack / Multi-Channel Workspace:** Rejected 6-channel Slack clone (`#general`, `#production`, etc.) — home-based SHG women will not adopt corporate chat workspaces; WhatsApp Voice IS the channel.
- **No LLM Rupee Arithmetic:** Never let an LLM sum expenses, calculate margins, or split member payouts. All math MUST run in deterministic Python tools.
- **No GST-Only Invoice OCR Corruption Detector:** Rejected comparing typed amount vs. printed invoice total because rural SHGs operate in a cash/*kaccha* bill economy (easily bypassed via inflated slips; false-positives on cash transport). Use **BOM Unit-Economics Sanity Checks** + immutable voice explanations instead.
- **No Anti-Leader Surveillance / Village "Anonymous" Whistleblower Portal:** Rejected because leaders are adoption gatekeepers and anonymity fails in 12-woman villages (social retaliation). Frame UX as **Protective Bookkeeping**, formalize a **transparent 6% Leader Coordination Fee**, and use **Pre-Payout Group Voice Pause (`Press 2`)**.
- **No Naive Photo-Stitching Quality AI:** Rejected claiming AI judges stitch strength/dimensions from dark phone photos alone. Enforce **Day-2 "First-2-Pieces" Golden Sample Gate** (photo next to a ₹10 note/ruler for basic visual assist + human Quality Didi sign-off) + 70/30 rework split rules.
- **No Replacing LokOS:** DAY-NRLM's **LokOS** already digitizes 94.16L SHGs for savings/credit. Position and engineer SakhiFlow strictly as the **Operational Order-to-Payout Companion** exporting clean vouchers for LokOS and banks.
- **No Scope Bloat in MVP:** Explicitly excluded from hackathon build: Buyer Portal, Supplier Portal, Multi-SHG Marketplace, 7-role RBAC (keep 2–3 roles: `leader`, `member`, `quality_didi`), and live telecom Exotel/Twilio Voice IVR setup if constrained to 24 hrs (use live WhatsApp Voice Notes + frontend Keypad/Speakerphone Simulator).
- **No Synchronous Blocking WhatsApp Webhooks:** Always return `HTTP 200 OK` in `<200ms` and run STT + RAG + LLM + TTS asynchronously.
- **No Waiting on Meta Business Verification:** Use **Twilio WhatsApp Sandbox** (or Meta Developer Test Number) for immediate hackathon testing.
- **Primary Hackathon LLM = Hosted Frontier + RAG (Not Local 27B GPU on Stage):** Ruled out relying solely on a local 27B QLoRA laptop server for the live demo due to VRAM OOM risk, slow inference, missing native vision, and JSON breakage; keep OpenAI-compatible client abstraction so local vLLM Qwen remains a drop-in production sovereignty option.

---

## 6. Current State & Next Steps
- **Completed Milestones:**
  - [x] Critiqued initial SAKHIFLOW SaaS vision and finalized Voice-First, Zero-App Agentic AI redesign.
  - [x] Finalized 4 Core Agentic AI Engines, BOM unit-economics audit logic, 6% Leader Fee, 70/30 rework split, and hard Collective Voice Quorum governance.
  - [x] Verified 2025–2026 national data (DAY-NRLM 10.08 Cr women / 92.3L SHGs, 3.76 Cr → 6 Cr Lakhpati Didi, IIM-A +61% income, PLFS 2025, GSMA, LokOS).
  - [x] Built concise 8-slide SIH 2026 presentation generator (`generate_sakhiflow_ppt.py`) + 200-word brief & 350-word detailed pitch copy.
  - [x] Finalized stack pivot to **Hosted Frontier API (Gemini 2.5 Flash) + Supabase `pgvector` RAG + Deterministic Python Tool Calling + Sarvam AI Voice + WhatsApp**.
- **Immediate Next Tasks in Execution Order (RAG → WhatsApp End-to-End):**
  - [ ] **Step 1 — Supabase Setup & Schema (`backend/seed/schema.sql`):** Provision Supabase project, enable `pgvector` + Storage bucket (`sakhiflow-media`), run DDL + append-only ledger trigger + `match_rag_knowledge` RPC.
  - [ ] **Step 2 — Seed SHG & RAG Knowledge Base (`seed_data.py`, `seed_rag.py`):** Seed "Lakshmi SHG" (5–10 members mapped to teammates' real phone numbers + Order `#SHG-104` for 500 cotton bags) and embed BOM norms (cotton bags/pickles), Karnataka/state minimum wages, and SHG rules (`6%` leader fee, `70/30` rework, `>20%` BOM flag) into `rag_knowledge`.
  - [ ] **Step 3 — Implement RAG Retriever (`backend/rag.py`) & Deterministic Tools (`backend/tools/*.py`):** Build & unit-test `retrieve_context(query, shg_id)` and all 4 engine tool modules (`calculate_true_cost`, `report_member_delay` / `find_available_peers`, `log_rework_split`, `audit_bom_expense` / `initiate_voice_payout_quorum` / `record_quorum_vote`).
  - [ ] **Step 4 — Wire Frontier LLM Orchestrator (`backend/agent/graph.py`):** Connect Gemini 2.5 Flash (with RAG context injection + strict tool schemas + multi-turn checkpoint state for `AWAITING_PEER_CONSENT` and `PAUSED_DISPUTE`). Test all 4 demo scenes via local CLI script before connecting WhatsApp.
  - [ ] **Step 5 — Build Voice & Audio Pipeline (`backend/voice.py`):** Integrate Sarvam AI STT + TTS and `ffmpeg` `.wav` → `.ogg` (`libopus`, `24k`) conversion + Supabase Storage upload for public media URLs.
  - [ ] **Step 6 — Connect WhatsApp Webhook (`backend/whatsapp.py`, `backend/main.py`):** Configure Twilio WhatsApp Sandbox, expose FastAPI `:8080` via `cloudflared tunnel`, wire async `POST /webhook/whatsapp` (inbound voice/photo/button → RAG + Agent → outbound `.ogg` voice note + interactive replies).
  - [ ] **Step 7 — Build 4-Screen Leader PWA (`frontend/`):** Connect Supabase Realtime for live updates (*Costing*, *Live Batch & 1-Tap Rescue Approval*, *BOM Ledger with Audio Player*, *Voice Quorum + Meeting Speakerphone Mode + LokOS/UPI Export*).
  - [ ] **Step 8 — End-to-End Rehearsal:** Run full 4-minute live demo script 5x on real teammates' phones; verify Speakerphone Mode acts as offline/Wi-Fi-lag fallback.
- **Open Questions / Unresolved Blockers:**
  - [ ] Confirm final WhatsApp provider for demo day: **Twilio WhatsApp Sandbox** (instant, requires teammates to send join code) vs. **Meta WhatsApp Cloud API Test Number** (native interactive buttons without sandbox prefix).
  - [ ] Confirm primary regional demo language (`hi-IN` Hindi vs. `kn-IN` Kannada) and verify Sarvam AI API key / free-tier credit balance before hackathon start.
  - [ ] Verify whether Gemini native audio ingestion replaces Sarvam STT for `.ogg` voice notes (keep Sarvam TTS for natural regional spoken output either way).