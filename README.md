# OpenWallet

A secure AI wallet that protects your credit card information when using AI assistants like openclaw. Instead of giving your AI agent raw card details, you configure OpenWallet with your card, spending rules, and limits. When the agent needs to make a purchase, it calls OpenWallet's API to retrieve your configuration, applies its own intelligence to verify the transaction is legitimate, and reports the outcome back to your OpenWallet dashboard.

Your card details are encrypted at rest using AES-256-GCM. The AI agent only ever sees them for the brief moment needed to complete a checkout form.

## How It Works

```
User configures OpenWallet (dashboard)
         ↓
AI agent calls GET /agent/config → gets card + whitelist + limits
         ↓
Agent runs fraud/policy checks (Cloudflare Radar, web search, etc.)
         ↓
Agent completes checkout (if approved) or stops (if denied)
         ↓
Agent calls POST /agent/log → outcome visible in dashboard
```

## Prerequisites

- Python 3.11+ and [uv](https://docs.astral.sh/uv/getting-started/installation/)
- Node.js 18+
- openclaw (or another Claude Code-compatible AI agent)

## Setup

### 1. Clone and configure

```bash
git clone <repo>
cd OpenWallet
```

### 2. Backend

```bash
cd backend
cp .env.example .env
```

Edit `.env` and set:
- `ENCRYPTION_KEY` — generate with: `python3 -c "import secrets; print(secrets.token_hex(32))"`
- `JWT_SECRET` — generate with: `python3 -c "import secrets; print(secrets.token_hex(32))"`

```bash
uv sync
uv run alembic upgrade head
uv run uvicorn app.main:app --reload --port 8000
```

The API will be available at `http://localhost:8000`. Interactive docs at `http://localhost:8000/docs`.

### 3. Frontend

```bash
cd frontend
cp .env.example .env   # VITE_API_URL=http://localhost:8000 is already set
npm install
npm run dev
```

The dashboard will open at `http://localhost:5173`.

### 4. Configure your wallet

1. Open `http://localhost:5173` and register an account
2. Go to **Cards** → add your credit card
3. Go to **Rules** → add the spending categories you want to allow (e.g., `groceries`, `software`, `travel`)
4. Go to **Limits** → set daily/monthly spending limits (optional)
5. Go to **Settings** → generate an Agent API Key — **copy it now, it won't be shown again**

### 5. Connect openclaw

Copy the skill to your openclaw project:

```bash
cp -r skill/ /path/to/openclaw/.claude/skills/openwallet/
```

Add the environment variables to openclaw (shell profile, `.env`, or however openclaw loads env vars):

```bash
export OPENWALLET_API_URL=http://localhost:8000
export OPENWALLET_API_KEY=owak_<your_key_from_step_4>
```

Openclaw will automatically discover the skill. When it needs to make a purchase, it will use OpenWallet to authorize the transaction.

## Docker Compose (alternative)

Run both backend and frontend with a single command:

```bash
cp backend/.env.example backend/.env
# Edit backend/.env to set ENCRYPTION_KEY and JWT_SECRET

docker compose up
```

- Backend: `http://localhost:8000`
- Frontend: `http://localhost:5173`

## Quick-Start Checklist

- [ ] Generate `ENCRYPTION_KEY` and `JWT_SECRET` and add to `backend/.env`
- [ ] Run `uv run alembic upgrade head` to initialize the database
- [ ] Start the backend (`uv run uvicorn ...`)
- [ ] Start the frontend (`npm run dev`)
- [ ] Register an account in the dashboard
- [ ] Add your credit card
- [ ] Add spending categories (e.g., `groceries`, `software`)
- [ ] Set spending limits (optional)
- [ ] Generate Agent API Key in Settings
- [ ] Copy skill to openclaw and set env vars

## Architecture

### Backend (`/backend`)
FastAPI + SQLAlchemy (async) + SQLite. Managed with `uv`.

Key endpoints:
- `POST /auth/register` / `POST /auth/login` — user auth (JWT)
- `GET|POST|PATCH|DELETE /cards` — card management (encrypted at rest)
- `GET|POST|PATCH|DELETE /rules` — category whitelist
- `GET|POST|PATCH|DELETE /limits` — spending limits
- `GET /transactions` — transaction audit log
- `POST /settings/agent-key/generate` — generate agent API key
- `GET /agent/config` — **agent endpoint**: returns decrypted card + config
- `POST /agent/log` — **agent endpoint**: records transaction outcome

### Frontend (`/frontend`)
React 18 + TypeScript + Vite + TailwindCSS + React Router. Native `fetch` API only (no Axios). React Context for auth state.

### Skill (`/skill`)
Claude Code agent skill. Place in `.claude/skills/openwallet/` in your openclaw project.

The skill implements a 3-step authorization flow:
1. **Zero-latency checks** (policy compliance, spoofing detection) — no external calls
2. **Parallel external checks** (Cloudflare Radar MCP + web search) — fired simultaneously
3. **Decision + checkout + log**

### Security

- Card PAN, expiry, CVV, and cardholder name are encrypted with AES-256-GCM before storage
- Per-field HKDF-SHA256 subkeys derived from a master key — PAN and CVV use independent keys
- Agent API key stored as SHA-256 hash only — raw key shown once and never stored
- Agent key is scoped only to `/agent/*` endpoints — cannot access user management routes
- All card access is logged with timestamp, merchant, amount, and outcome

### Agentic Commerce Protocol Compliance

**ACP (OpenAI + Stripe):** OpenWallet functions as an ACP-compatible buyer wallet. Every transaction logged satisfies ACP's auditability requirements. The v2 upgrade path uses Stripe Shared Payment Tokens (SPTs) instead of raw card details.

**AP2 (Google):** Every transaction log entry includes an `ap2_mandate_ref` UUID. The `/agent/config` response is structured as a machine-readable Intent Mandate. Deny reason codes map to AP2 mandate violation categories.

## Development

```bash
# Run backend tests
cd backend && uv run pytest

# Type-check frontend
cd frontend && npm run build
```

API documentation (auto-generated): `http://localhost:8000/docs`
