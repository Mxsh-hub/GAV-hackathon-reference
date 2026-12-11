# SakhiFlow — Frontend Implementation Plan (Updated)

## Scope & Strict Boundaries
- **Frontend UI Only:** Strictly no backend, AI, or database code—and no replicating backend calculations or database logic in the frontend.
- **Open Endpoints for Backend & DB:** All network calls will go through a clean, open API client (`src/lib/endpoints.ts`) driven by `NEXT_PUBLIC_API_BASE_URL` (with configurable endpoint paths matching `context.md`), leaving the actual endpoints open for the backend and database team to connect. Frontend state will only manage UI rendering (chat threads, composer inputs, audio playback controls, and active sandbox selection).
- **Clean Separation from Reference Files:** All existing files in the root folder (`src/`, `package.json`, `index.html`, `vite.config.ts`, etc.) stay untouched as reference. All new frontend work will live in a separate **`frontend/`** directory.
- **No Landing / Intro Page:** The app opens directly on **Page 1** (`/`).
- **Page 1 + Menu Bar Only (Other Pages Later):** We will build the **Top Menu Bar** with navigation items for the future Leader PWA screens (`/costing`, `/batch`, `/ledger`, `/payout`) as simple placeholder/stub routes for now, and focus implementation entirely on **Page 1: the 3 Twilio WhatsApp Sandboxes**.

---

## Tech Stack (Inside `frontend/`)
- **Framework:** Next.js (App Router) + React + TypeScript
- **Styling & Icons:** Tailwind CSS + `lucide-react`
- **Media & Audio UI:** Standard HTML5 `<audio>` player for incoming `.ogg`/`.wav` voice note URLs from the backend, plus browser `MediaRecorder` mic capture in the composer so users can record and preview/send voice notes from the sandbox UI.

---

## Proposed Directory Structure (`frontend/`)

```text
frontend/
├── package.json
├── tsconfig.json
├── next.config.ts
├── .env.local.example                  # NEXT_PUBLIC_API_BASE_URL=http://localhost:8080
└── src/
    ├── app/
    │   ├── layout.tsx                  # Persistent Top Menu Bar + global dark/WhatsApp layout
    │   ├── page.tsx                    # PAGE 1 (Main): 3 Twilio WhatsApp Sandboxes
    │   ├── costing/page.tsx            # Stub placeholder ("Coming next" — linked from Menu Bar)
    │   ├── batch/page.tsx              # Stub placeholder ("Coming next" — linked from Menu Bar)
    │   ├── ledger/page.tsx             # Stub placeholder ("Coming next" — linked from Menu Bar)
    │   └── payout/page.tsx             # Stub placeholder ("Coming next" — linked from Menu Bar)
    ├── components/
    │   ├── nav/
    │   │   └── WorkspaceMenuBar.tsx    # Top menu bar (Sandboxes + 4 Leader PWA nav tabs)
    │   └── whatsapp/
    │       ├── ThreeSandboxStudio.tsx  # 3-column desktop grid + mobile/tablet role tab switcher
    │       ├── TwilioSandboxPhone.tsx  # Reusable Twilio WhatsApp Sandbox phone frame
    │       ├── SandboxHeader.tsx       # Sandbox contact (+1 415 523 8886), role badge, language pill
    │       ├── MessageBubble.tsx       # Text, .ogg voice note, image/receipt, interactive buttons
    │       ├── VoiceNotePlayer.tsx     # Play/pause waveform bar, duration, speed, transcript toggle
    │       ├── SandboxComposer.tsx     # Message input, mic voice recorder, image upload, send button
    │       └── MemberSwitcher.tsx      # Switch Member sandbox identity (Sunita, Kavya, Meena, Quality Didi)
    ├── lib/
    │   └── endpoints.ts                # Open API endpoint hooks & Twilio webhook payload builders
    └── types/
        └── sandbox.ts                  # TypeScript interfaces for sandboxes, messages & payloads
```

---

## Page 1 Design: 3 Twilio WhatsApp Sandboxes (`/`)

On desktop (`lg+`), Page 1 displays **3 Twilio WhatsApp Sandbox phone frames side-by-side** (with a 3-tab switcher on smaller screens):

### 1. Sandbox 1 — SHG Member
- **Identity:** SHG Member (`+91 ...`), with a compact **Member Switcher** dropdown/pills (`Sunita`, `Kavya`, `Meena`, `Quality Didi`) and regional language indicator (`hi-IN` / `kn-IN`).
- **Twilio Sandbox UI:**
  - Header showing `SakhiFlow • Twilio Sandbox (+1 415 523 8886)` + sandbox join status (`Connected`).
  - Support for incoming/outgoing text, playable `.ogg` voice note bubbles (with optional transcript toggle), photo messages (e.g., Day-2 sample), and interactive button replies (`[1 - Approve]`, `[2 - Question]`, `[Yes]`, `[No]`).
  - Composer with text box, mic button to record voice notes, and image attach button.

### 2. Sandbox 2 — SHG Leader
- **Identity:** SHG Leader (`Rekha Devi — Lakshmi SHG`, `+91 ...`).
- **Twilio Sandbox UI:**
  - Same authentic Twilio WhatsApp phone frame tailored for the Leader role.
  - Supports receiving structured alerts/cards, tapping 1-tap approval buttons (`[Approve Rebalance]`), attaching *kaccha* bill photos, and recording/sending 10-second voice explanations.

### 3. Sandbox 3 — Dealer / Buyer
- **Identity:** Wholesale Buyer / Cloth Dealer (`+91 ...`).
- **Twilio Sandbox UI:**
  - Same authentic Twilio WhatsApp phone frame tailored for the Dealer/Buyer role.
  - Supports sending order offers/cloth bill attachments, viewing counter-quote messages, and tapping interactive acceptance/negotiation buttons.

---

## Open Endpoint Hooks (`src/lib/endpoints.ts`)

Instead of embedding backend or database logic, `endpoints.ts` exposes clean, typed client hooks pointing to `NEXT_PUBLIC_API_BASE_URL` (gracefully showing local UI preview state if the backend URL is not yet connected):
- `sendSandboxMessage(payload)` → `POST /webhook/whatsapp` (sends Twilio-compatible form/JSON payload with sender phone, role, text, media/audio blob URL, or interactive button payload)
- `fetchThreadMessages(role, memberId)` → open GET hook for polling/hydrating chat history once backend/DB is wired
- `triggerEndpointAction(path, body)` → open helper for button callbacks (e.g., `/api/orders/{order_id}/approve-rebalance`, `/api/orders/{order_id}/initiate-payout`)

---

## Top Menu Bar (`WorkspaceMenuBar.tsx`)

- **WhatsApp Sandboxes** (`/`) — Active Page 1
- **New Order & FairPrice** (`/costing`) — Placeholder route (to be built later)
- **Live Batch & Rescue** (`/batch`) — Placeholder route (to be built later)
- **BOM Ledger** (`/ledger`) — Placeholder route (to be built later)
- **Voice Quorum & Payout** (`/payout`) — Placeholder route (to be built later)

---

## Verification Plan
1. Run `npm run lint` / `npx tsc --noEmit` and `npm run build` inside `frontend/`.
2. Open `/` in the browser and verify:
   - App lands directly on Page 1 with all 3 Twilio WhatsApp Sandboxes (**SHG Member**, **SHG Leader**, **Dealer**) visible side-by-side on desktop and switchable on mobile.
   - Top Menu Bar renders cleanly and navigates to the placeholder routes (`/costing`, `/batch`, `/ledger`, `/payout`) and back to `/`.
   - Each sandbox composer can type text, attach an image preview, record/play a voice note, and dispatch a message payload through the open endpoint hook without errors.
