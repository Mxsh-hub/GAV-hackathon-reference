# FEATURE_CONTEXT.md — SakhiFlow Complete Feature Specification

> **Purpose:** Complete functional & technical feature reference for **SakhiFlow** (Voice-First Agentic AI Coordinator for Indian Women's Self-Help Groups — Team InoYuva, SIH 2026).  
> **Build Tags Used Throughout:**  
> - `[MVP]` — Core hackathon deliverable (must work live in demo).  
> - `[MVP-Lite]` — Lightweight/simulated version in hackathon MVP, full production upgrade in Phase 2.  
> - `[Phase 2]` — Post-hackathon scale capability (architecture-ready in schema/design).

---

## 1. Master Feature Map

| Domain | Feature Module | Priority | Primary User |
| :--- | :--- | :---: | :--- |
| **Access Channels** | WhatsApp Voice, Media & Interactive Buttons | `[MVP]` | Leader & Members |
| **Access Channels** | Basic Keypad Phone IVR & Missed-Call Callback | `[MVP-Lite]` | Non-Smartphone Members |
| **Access Channels** | Weekly Meeting Speakerphone Mode (Zero-Phone) | `[MVP]` | Zero-Phone Members |
| **Core Engine 1** | Conversational Costing Engine ("FairPrice") | `[MVP]` | Leader |
| **Core Engine 2** | Autonomous Allocation & Mid-Order Rescue | `[MVP]` | Leader & Members |
| **Core Engine 3** | "First-2-Pieces" Golden Sample QA Gate | `[MVP]` | Quality Didi & Members |
| **CV Pre-Processing** | Item Isolation & Scale Calibration (₹100 Note) | `[MVP-Lite]` | Quality Didi & Members |
| **CV Pre-Processing** | Color Correction & Indoor Lighting Normalization | `[MVP-Lite]` | Quality Didi & Members |
| **Core Engine 4** | BOM Unit-Economics Auditor & Append-Only Ledger | `[MVP]` | Leader & Group |
| **Core Engine 4** | Collective Voice Quorum Lock & Payout Engine | `[MVP]` | All Members (Group) |
| **Negotiation AI** | The Negotiator (External Buyer + Internal Peer) | `[MVP]` | Leader & Members |
| **Multi-SHG Scale** | Cluster Swarm (Multi-SHG Collaborative Orders) | `[Phase 2]` | Cluster / Federation |
| **Leader Interface** | 4-Screen Offline-First Mobile Web PWA | `[MVP]` | Leader / Udyog Sakhi |
| **Ecosystem & DPI** | LokOS Companion Export, UPI Batch & RAG Engine | `[MVP]` | Leader, Banks, SRLMs |
| **Trust & Safety** | Audio Contribution Passbook & Dispute Escalation | `[Phase 2]` | Members & NGOs |

---

## 2. Multi-Channel Zero-App Inclusive Access

> **Design Rule:** ~30% of rural Indian women are non-literate (PLFS 2025) and only ~35% own personal smartphones (GSMA). Members NEVER install an app. Only 1 person (the Leader / *Udyog Sakhi*) uses the 4-screen web PWA.

### 2.1 Complete WhatsApp Feature Suite `[MVP]`
All SHG members and the Leader communicate through **one unified SakhiFlow WhatsApp Business number** (Twilio Sandbox for hackathon / Meta Cloud API for production). Phone-number lookup automatically routes permissions by role (`leader`, `member`, `quality_didi`).

1. **Native Regional Voice Note Ingestion & Replies:**
   - Members speak naturally in code-mixed Hindi, Kannada, Tamil, Marathi, etc. (`.ogg` Opus voice notes).
   - Transcribed via Sarvam AI STT (or Gemini native audio) and answered with **warm, 2–3 sentence spoken regional voice bubbles** (`Sarvam TTS` → `ffmpeg -c:a libopus -b:a 24k reply.ogg` so WhatsApp renders a native playable waveform, not a generic file attachment).
2. **Interactive Action Buttons & Quick Replies:**
   - Eliminates typing for low-literacy users using 1-tap buttons paired with audio instructions:
     - *Work Allocation / Rescue:* `[Yes, Take +15]` / `[Can Take Less]` / `[No]`
     - *Day-2 Sample QA:* `[Approve Sample]` / `[Request Rework]`
     - *Payout Quorum:* `[1 - Haan, Approve]` / `[2 - Sawaal Hai / Pause]`
3. **Buyer Order Forwarding & Auto-Extraction:**
   - Leader forwards a buyer's WhatsApp text, voice note, PDF, or screenshot directly to SakhiFlow → AI extracts product, quantity, deadline, buyer budget, and immediately starts the FairPrice Costing Interview.
4. **Voice & Photo *Kaccha* Bill Logging:**
   - Leader sends a voice note (*"Cloth bought ₹19,500 cash"*) or snaps a photo of a handwritten *kaccha* shop slip → logged directly to the BOM Auditor without needing GST invoices.
5. **Day-2 Sample Photo Submission & Visual Feedback:**
   - Member snaps and sends a photo of her first 2 completed items next to a ₹10 note → triggers Item Isolation, Color Correction, and Quality Didi review.
6. **Proactive Autonomous Check-Ins & Nudges:**
   - Scheduled voice check-ins sent automatically on **Day 2** (First-2 QA reminder), **Day 4** (mid-order delay detection), **Day 8** (consolidation readiness), and **Day 10** (payout quorum statement).
7. **WhatsApp-Shareable Buyer Quote & Status Cards:**
   - Generates clean, forwardable Hindi/English counter-offer quote images/PDFs and read-only delivery status summaries so buyers never need a portal login.
8. **Voice-Captured Dispute Recording:**
   - When a member taps `[2 - Sawaal Hai]` on payday, WhatsApp immediately prompts her to record a voice note explaining her issue; the audio is stored immutably and halts payout until reconciled.

### 2.2 Basic Keypad Phone / Feature-Phone IVR Suite `[MVP-Lite]`
Built specifically for the 40%+ rural women who share a family handset or use ₹1,200 basic 2G/4G keypad phones with no WhatsApp or mobile internet.

1. **Zero-Cost Missed-Call Trigger:**
   - A member gives a missed call to the SHG's SakhiFlow toll-free/virtual number whenever the shared household phone is available (e.g., evening). The call disconnects automatically (₹0 cost to her) and SakhiFlow immediately calls her back in her native language.
2. **Automated Outbound Voice Calls (8kHz Telephony):**
   - Powered by Twilio Voice / Exotel connected to Sarvam AI / BHASHINI 8kHz telephony TTS/STT for crisp voice clarity on rural cellular networks.
3. **Simple DTMF Keypad Controls:**
   - `Press 1` — Confirm work assignment / Approve final payout.
   - `Press 2` — Flag a question / Record a voice dispute (pauses group payout).
   - `Press 3` — Repeat personalized earnings statement (piece count, rate, advances, net ₹).
   - `Press 4` — Report a production delay (record spoken updated quantity).
   - `Press 9` — Request callback from SHG Leader.
4. **Compact Regional SMS Receipts:**
   - After every approved milestone or payout, sends a short, readable SMS receipt (e.g., `SakhiFlow #104: 45 bags x Rs.22 - Rs.200 adv = Rs.790 APPROVED`).
5. **Interactive Frontend Keypad Simulator `[MVP]`:**
   - Built directly into the Leader PWA for hackathon demo reliability—simulates a live ₹1,200 keypad phone receiving the real Sarvam TTS audio call and sending live DTMF `1`/`2` signals straight to the Supabase quorum lock.

### 2.3 Weekly Meeting Speakerphone Mode `[MVP]`
Ensures **100% inclusion** even for women with zero personal or shared phone access (and acts as a bulletproof demo fallback).

1. **Sequential Roll-Call Audio Player:** During the weekly SHG meeting, the Leader opens *Speakerphone Mode* on her phone and places it on loudspeaker. SakhiFlow plays each member's personalized 30-second earnings statement one by one.
2. **Spoken Verbal Consent Stamp:** After each statement plays, the member speaks her consent (`"Haan, mera hisaab theek hai"`) or question into the mic. The audio clip is recorded, timestamped, linked to `payout_approvals`, and flips her quorum status to `approved` or `disputed`.
3. **Offline Audio Caching:** Pre-downloads all 15 member audio statements onto the Leader's PWA when signal is available so meetings work smoothly in zero-network village halls.

---

## 3. The 4 Core Agentic AI Engines `[MVP]`

> **Hybrid AI Principle:** Frontier LLM (`gemini-3.1-flash-lite` + Supabase `pgvector` RAG) handles multilingual understanding, reasoning, voice interviews, and autonomous multi-turn negotiation. **Deterministic Python tools execute 100% of rupee math, BOM variance calculations, and payout locks** — zero LLM arithmetic hallucinations.

### 3.1 Engine 1 — Conversational Costing Engine ("FairPrice")
Directly eliminates the **30–40% underpricing trap** caused by blank forms and forgotten indirect costs.

- **Guided Voice Interview (No Blank Spreadsheets):** When a buyer offer arrives (e.g., 500 cotton bags at ₹27,000), the agent interviews the Leader in 2–3 quick voice turns (*"How much cloth per bag? Minutes to stitch 1 bag? Packaging & auto cost?"*).
- **RAG-Backed Hidden Cost Injection:** Automatically retrieves regional benchmarks from Supabase `pgvector` and surfaces costs SHGs routinely forget:
  - **Fair Labour Floor:** Converts stitching minutes into hourly/daily wage compared against State Minimum Wage / MGNREGA daily floor (immediately warns if implied wage falls below legal minimum).
  - **Material Wastage & Spoilage Buffer:** Default `8%` for garment cutting scraps / food spoilage.
  - **Household Overheads:** Electricity, LPG gas, sewing machine oil, needles, thread.
  - **Working Capital Cost:** Accounts for SHG corpus / bank loan interest when raw material is bought upfront and corporate buyers pay 30–60 days post-delivery.
  - **Transparent Leader Coordination Fee (`5–8%`, default `6%`):** Explicitly pays the Leader for sourcing, market runs, QA checks, and delivery—removing the economic incentive to skim money informally.
- **Deterministic Underpricing Alert:** Computes exact `true_floor_price`, `recommended_piece_rate`, and `loss_at_buyer_offer` (e.g., `₹27,000 offer vs ₹39,500 floor = -₹12,500 loss`), then hands straight off to **The Negotiator**.

### 3.2 Engine 2 — Autonomous Allocation & Mid-Order Rescue Engine
Replaces verbal notebooks and 50+ stressful follow-up calls with true multi-turn Agentic AI.

- **Consent-Based Capacity Allocation:** Uses each member's declared daily capacity, skill tags, and current workload to propose a fair split—then autonomously contacts every member via WhatsApp voice/IVR to confirm consent and log **raw material issued** (e.g., `40 bags = 16m cloth issued to Sunita`).
- **Autonomous Mid-Order Rescue Loop (LangGraph Checkpointed State):**
  1. **Sense:** Proactive Day-4 voice check-in receives Sunita's regional voice note: *"Mera beta bimar hai, 40 nahi sirf 15 bag ban payenge."*
  2. **Reason:** Deterministic tool calculates exact shortfall (`-25 bags`) AND exact unused raw material sitting at Sunita's home (`10 meters cloth`). Queries peers ahead of schedule with spare capacity (`Kavya`, `Meena`).
  3. **Act (Autonomous Outreach):** Without disturbing the Leader yet, the agent sends voice offers to Kavya and Meena (`+15` and `+10` bags at ₹22/piece) and checkpoints thread state as `AWAITING_PEER_CONSENT`.
  4. **Converge & Seek Human Approval:** Once peers confirm by voice/button (`deficit == 0`), the agent generates **one consolidated 1-tap approval plan** for the Leader, including exact physical cloth pickup/drop instructions (`Collect 10m from Sunita → 6m Kavya, 4m Meena`) and auto-updated payout previews.

### 3.3 Engine 3 — "First-2-Pieces" Golden Sample QA Gate + Visual Pre-Processing
Solves the **real root cause of bulk batch rejections**: verbal specification drift across 15 homes caught too late on Day 9.

- **Day-1 Golden Sample Card:** Leader creates one approved benchmark piece, records a 20-second voice guide (*"14-inch strap, double-stitched X-box, dark indigo dye"*) + reference photo. Sent to all 15 women before production begins.
- **Mandatory Day-2 "First-2" Gate:** No woman proceeds to stitch all 40 pieces unchecked. After finishing her **first 2 items**, she submits a photo (for garments/crafts) or completes a voice hygiene checklist (for food/pickles). Catching a 2-inch handle error on Bag #2 prevents 38 rejected bags!
- **Item Isolation (Foreground Segmentation & Scale Calibration) `[MVP-Lite]`:**
  - *Problem:* Photos taken in rural homes have chaotic backgrounds (floral bedsheets, dim earthen/tiled floors, cluttered tables) that confuse visual comparison, and raw phone photos lack physical measurement scale.
  - *How It Works:*
    1. **Reference Anchor Detection:** Member places a ubiquitous **Indian ₹10 currency note** (`123mm × 63mm`, or steel ruler) next to the item on a flat surface.
    2. **Foreground Segmentation (`Item Isolation`):** Runs lightweight foreground extraction (`rembg` / `U2-Net` / OpenCV GrabCut or multimodal bounding-box crop) to strip away the messy background and isolate strictly the handmade product silhouette + anchor note.
    3. **Pixel-to-Millimeter Calibration:** Uses the known `123mm × 63mm` dimensions of the isolated ₹10 note (correcting perspective skew via homography transform) to measure actual bag height, width, and strap length within ±5mm tolerance against the Day-1 Golden Sample specs.
- **Color Correction & Indoor Lighting Normalization `[MVP-Lite]`:**
  - *Problem:* Home-based artisans photograph items indoors under warm yellow tungsten bulbs, dim CFLs, or afternoon shadows—making identical cotton fabric look cream in one house and mustard in another, causing false QA rejections or missed dye-lot mismatches.
  - *How It Works:*
    1. **White-Balance & Chromatic Adaptation:** Uses the known printed color profile of the **₹10 note / white paper corner** (or Gray-World / Von Kries chromatic adaptation fallback) to neutralize warm yellow/blue indoor lighting casts and normalize exposure/gamma.
    2. **Perceptual Dye-Lot Comparison (CIELAB $\Delta E$):** Converts the isolated, color-corrected item and the Day-1 Golden Sample into **CIELAB color space** and computes $\Delta E_{2000}$ distance across sampled fabric patches. Flags true dye-lot mismatches (e.g., wrong fabric shade or faded print) while ignoring room lighting differences!
- **Food & Non-Visual Hygiene Checklist Mode:** For pickles, papads, masalas, and snacks, replaces visual photo inspection with a structured regional-language audio checklist (jar seal check, oil topping level, net weight grams, dry-utensil hygiene, batch date sticker).
- **Human-in-the-Loop Quality Didi Verdict:** AI never auto-rejects an artisan's work. It delivers the isolated, color-corrected side-by-side comparison + anomaly notes to the designated **Quality Didi / Leader** on WhatsApp for the final `[Approve]` or `[Request Rework]` tap.
- **Fair Rework Split Ledger (`70 / 30` Rule):** If 5 of Asha's bags fail inspection and Meena repairs them, the system applies the group's pre-agreed rule (e.g., Asha keeps `70%` of the piece rate, Meena earns `30%`) transparently—zero payday arguments.

### 3.4 Engine 4 — BOM Unit-Economics Auditor & Collective Voice Quorum
Replaces naive GST invoice OCR and arbitrary splits with cash-economy-proof accountability.

- **BOM Unit-Economics Sanity Auditor (Works on *Kaccha* Bills & Cash):**
  - Rather than failing when rural vendors give scribbled paper slips or no receipt (auto-rickshaws), the engine checks **cumulative spend per unit against RAG BOM norms** (e.g., *"Order #104 budgeted ₹22/bag for cloth; logged ₹19,500 = ₹39/bag (+77% spike)"*).
  - Catches inflated *kaccha* bills **even when the handwritten receipt matches the typed entry**.
  - **Protective Bookkeeping Framing:** Never accuses the Leader of theft. Calmly asks for a **10-second voice note explaining the variance** (e.g., *"bought thicker fabric / extra cloth saved for next order"*) and binds that audio permanently to the ledger entry.
- **Append-Only Immutable Financial Ledger:**
  - Enforced at the PostgreSQL trigger level (`BEFORE UPDATE OR DELETE` raises exception). Any mistake must be fixed via a visible linked `adjustment` row (`parent_entry_id`) with a mandatory voice explanation.
- **Real-World Messy-Money Support:**
  - Handles **partial buyer tranches** (30% advance → raw material & interim cash advances; 70% delivery settlement), **priority repayment** of the SHG internal savings box / linked bank loan before profit split, transparent **6% Leader Fee**, and **group reserve fund** retention.
- **Personalized 30-Second Audio Earnings Statements:**
  - Auto-generates an individualized regional audio breakdown for every woman: *"Namaste Priya didi. Buyer paid ₹39,500. Materials ₹16,000, transport ₹800, group savings ₹2,000, leader fee ₹2,000. You made 45 approved bags at ₹22 = ₹990, plus ₹33 for 5 rework fixes, minus ₹200 advance = **₹823 payable to you**."*
- **Hard Collective Voice Quorum Lock:**
  - Payout batch initializes as `LOCKED`.
  - Any single member pressing `2` (`Sawaal Hai`) immediately transitions batch to `PAUSED_DISPUTE`, logs her voice question, and blocks disbursement until resolved openly.
  - Only when approvals hit the group's configured quorum (default `100%`) does status flip to `UNLOCKED`, releasing the UPI Batch Sheet and LokOS Export.

---

## 4. "The Negotiator" — Dual-Mode Autonomous Negotiation Engine `[MVP]`

The Negotiator operates on **two fronts**—protecting the SHG externally against exploitative bulk buyers, and coordinating fairly internally across members.

### 4.1 External Buyer Negotiator (Protecting Group Margins)
1. **Walk-Away Floor & Margin Guardrail:** Enforces the deterministic floor price from Engine 1 so leaders never cave under buyer pressure into loss-making deals.
2. **Transparent Cost-Card Generator:** Produces a clean, professional, WhatsApp-forwardable **Cost Breakdown Quote Card (PDF/Image)** showing raw materials, fair artisan wage, packaging, and modest group margin—shifting buyer talks from emotional haggling to transparent B2B costing.
3. **Polite Counter-Offer Script Writer:** Drafts culturally fluent, confident counter-offer messages (in English or regional languages) the Leader can copy/forward in 1 tap—covering:
   - Price revision (*"At ₹60/bag our cloth and fair wages aren't covered; our transparent rate is ₹79/bag"*).
   - Advance payment terms (*"30% raw-material advance upfront so the SHG avoids loan interest"*).
   - Realistic delivery buffer negotiation.
4. **3-Option Value-Engineering Counter-Proposals:** If a buyer insists on a hard budget cap (e.g., strictly ₹30,000), The Negotiator mathematically proposes **3 fair alternatives** instead of cutting women's wages:
   - *Option A (Full Spec):* 500 bags @ ₹79 = ₹39,500 (10 days).
   - *Option B (Reduced Qty):* 380 bags @ ₹79 = ₹30,020 (7 days — preserves full fair wage!).
   - *Option C (Adjusted Spec):* 500 bags in lighter 180 GSM canvas / simpler print @ ₹64 = ₹32,000.

### 4.2 Internal Peer Negotiator (Fair Workload & Emergency Handoffs)
1. **Consent-First Dynamic Bargaining:** Never silently dumps extra work onto a woman. Messages peers with exact earning upside (*"Take 15 extra bags by Friday for ₹330 extra"*) and adapts dynamically if a peer counter-offers (*"I can only take 8, not 15"* → Negotiator accepts 8 and automatically messages the next peer for the remaining 7).
2. **Rework Fixer Negotiation:** When Day-2 or final QA flags repairable defects and the original maker is unavailable, negotiates a fixer volunteer at the transparent `30%` rework rate.
3. **Material Swap Coordination:** Negotiates convenient pickup/dropoff timings between neighboring homes for unused raw materials (cloth, spice packets, jars) so nothing is wasted or double-purchased.

---

## 5. "Cluster Swarm" — Multi-SHG Collaborative Production Network `[Phase 2]`

Enables small 10–15 woman village SHGs to **swarm together like a coordinated micro-factory** to win large ₹2 lakh – ₹20 lakh corporate, retail, and government (GeM / school uniform / festive hamper) bulk orders that no single SHG could ever fulfil alone.

### 5.1 Core Swarm Capabilities
1. **Cluster Capability & Live Capacity Graph:**
   - Registers every SHG within a Village Organization (VO) / Cluster Level Federation (CLF) with verified skill profiles (`tailoring`, `embroidery`, `block_printing`, `pickle_making`, `gift_packaging`), past on-time reliability score, and live available capacity.
2. **Automated Mega-Order Decomposition (Swarm DAG):**
   - Breaks a complex bulk order (e.g., *2,000 customized corporate Diwali hampers in 14 days*) into an interdependent **Directed Acyclic Graph (DAG)** of specialized sub-orders:
     - `SHG-A (15 women):` Stitch 2,000 cotton tote bags (Days 1–7)
     - `SHG-B (12 women):` Hand-block print & embroidery on semi-finished bags (Days 5–10)
     - `SHG-C (10 women):` Produce 2,000 spice/millet snack jars (Days 1–9)
     - `SHG-D (10 women):` Final QA inspection, assembly & hamper boxing (Days 9–14)
3. **Inter-SHG Handoff Verification:**
   - Every movement of semi-finished goods between SHGs (e.g., SHG-A handing 500 stitched bags to SHG-B) triggers a quick **Dual-Leader WhatsApp Handoff Check** (quantity + photo + voice confirm) so defects or shortages never become a blame game between villages.
4. **Cross-SHG Swarm Rescue (Elastic Overflow):**
   - If `SHG-A` faces a local village outage, harvest rush, or illness and falls short by 150 bags, the Swarm Orchestrator detects the critical-path risk to `SHG-B` and **autonomously broadcasts a paid overflow bid** to idle stitching SHGs in the same cluster—preserving the corporate deadline!
5. **Pooled Wholesale Raw Material Procurement:**
   - Aggregates raw material bills of materials across all participating SHGs in a swarm (e.g., 800 meters of canvas + 2,000 glass jars) to negotiate **10–15% wholesale mandi bulk discounts** via a shared supplier quotation—passing savings straight into member margins.
6. **Compartmentalized Ledgers & Federated Quorum:**
   - Money is NEVER muddled across groups. Each SHG in the swarm operates its own isolated append-only ledger, BOM audit, and internal 100% member voice quorum for its sub-order tranche, while the Cluster Coordinator / Buyer sees a single unified progress bar and consolidated GST/delivery invoice.

---

## 6. Leader Mobile Web PWA & Supporting Platform Features

### 6.1 4-Screen Leader Mobile Web PWA `[MVP]`
Designed with large touch targets, visual icons, zero accounting jargon, and instant **Hindi / Kannada / English** language switching:
1. **Screen 1 — FairPrice & Negotiator Hub:** Upload/paste buyer order, view voice costing breakdown, flag loss warnings, generate & share 3-option WhatsApp counter-quotes.
2. **Screen 2 — Live Batch, QA & Rescue Radar:** Live Supabase Realtime member progress bars, Day-2 First-2 isolated/color-corrected QA comparison cards (`[Approve]` / `[Rework]`), and 1-tap confirmation cards for autonomous Mid-Order Rescue plans.
3. **Screen 3 — Protective BOM Ledger:** Append-only timeline of buyer tranches, material expenses, and advances; red/amber BOM variance badges; inline **audio players** for every Leader voice explanation; *kaccha* bill photo viewer.
4. **Screen 4 — Voice Quorum, Speakerphone & Payout Hub:** Live quorum progress ring (`12 / 15 Approved`), paused dispute alerts with playable member voice questions, **Meeting Speakerphone Mode**, **Keypad IVR Simulator**, and 1-click **UPI Batch + LokOS Export** (disabled while `LOCKED`).

### 6.2 Offline-First Resilience `[MVP-Lite]`
- Leader PWA caches active order data, member lists, and pre-generated 30-second audio statements via Service Workers / IndexedDB.
- Expense logs, Day-2 QA approvals, and Meeting Speakerphone verbal consents queue locally during village network drops and auto-sync chronologically on reconnect.

### 6.3 LokOS & Bank-Linkage Companion Bridge `[MVP]`
- **Zero Double Bookkeeping:** Complements DAY-NRLM's **LokOS / SHE-LEAPS** platform (which handles SHG savings, internal lending, and federation compliance) instead of competing with it.
- **Post-Quorum Exports:** Once `payout_batches.status == 'UNLOCKED'`, generates:
  1. **UPI / Bank Disbursement Batch Sheet (CSV/PDF):** Ready for bank passbook entry or bulk UPI transfer.
  2. **LokOS-Compatible Order Profit Voucher (JSON/PDF):** Clean net order surplus, SHG corpus repayment, and reserve contribution summary.
  3. **Verifiable Cash-Flow Proof for Banks:** Builds auditable order-delivery history to help SHGs qualify for higher-tier bank credit limits at lower interest rates.

### 6.4 Dynamic RAG Knowledge Engine `[MVP]`
- Powered by **Supabase `pgvector`**, storing continuously updatable operational intelligence without retraining LLMs:
  - Product-category BOM unit norms (garments, bags, pickles, papads, handicrafts).
  - State-wise minimum wage & MGNREGA daily labour benchmarks.
  - Group-specific constitution rules (`leader_fee_pct`, `rework_maker_pct`, `quorum_pct`, `bom_variance_threshold`).
  - Historical order cost trends (detects seasonal raw material inflation across orders).

### 6.5 Sovereign Open-Weights Model Portability `[MVP Architecture-Ready]`
- All LLM calls route through an OpenAI-compatible client abstraction.
- Hackathon runs on **Hosted Frontier API (`gemini-2.5-flash`)** for sub-2s latency, multimodal vision, and ~99% tool-calling reliability; state SRLMs can switch 1 environment variable (`LOCAL_LLM_BASE_URL=http://localhost:8000/v1`) to run a **local QLoRA-tuned Qwen 27B (vLLM)** on sovereign government infrastructure.

### 6.6 Portable Member Contribution Passbook & Escalated Dispute Review `[Phase 2]`
- **Audio + Visual Personal Work History:** Each woman builds a portable, non-punitive record of her completed orders, approved quality rate, and verified earnings (no toxic competitive leaderboards)—useful for individual micro-credit or livelihood scheme eligibility.
- **Graduated Dispute Escalation:** Disputes are first paused and resolved openly inside the SHG meeting via voice reconciliation. Only if a payout remains `PAUSED_DISPUTE` beyond a configured window (e.g., 72 hours) can an authorized **Federation / Block Mission Manager (BMM)** view a read-only audit snapshot (ledger + audio logs) to mediate fairly.