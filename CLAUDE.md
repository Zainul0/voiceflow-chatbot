# VoiceFlow-Agent — Project Spec

## What This Is
A Node.js chatbot project that integrates with the [Voiceflow](https://voiceflow.com) platform via its REST API. Provides two interfaces: a CLI terminal chatbot and a browser-based web chat UI with an Express backend.

## Architecture

```
Browser / CLI
     │
     ▼
[ Express server (server.mjs) ]   ← keeps API key server-side
     │
     ▼
[ src/voiceflow.mjs ]             ← reusable API client module
     │
     ▼
[ Voiceflow Runtime API ]
  https://general-runtime.voiceflow.com
```

## Repository Layout

```
VoiceFlow-Agent/
├── CLAUDE.md              ← this file
├── package.json           ← ESM, Node 18+, deps: express dotenv uuid
├── .env                   ← real secrets (git-ignored)
├── .env.example           ← template (committed)
├── .gitignore
├── src/
│   └── voiceflow.mjs      ← Voiceflow API client (interact, launch, reset, extractText)
├── chat.mjs               ← CLI interactive chatbot
├── server.mjs             ← Express server + API proxy
└── public/
    └── index.html         ← Browser chat UI (vanilla JS, no build step)
```

## Environment Variables

| Variable | Description | Example |
|----------|-------------|---------|
| `VOICEFLOW_API_KEY` | Project API key from Voiceflow Settings → API keys | `VF.DM.xxxxxx` |
| `VOICEFLOW_VERSION_ID` | Which published version to target | `production` or `development` |
| `PORT` | Express server port | `3000` |

## Voiceflow API Reference

**Base URL:** `https://general-runtime.voiceflow.com`

| Action | Method | Path | Notes |
|--------|--------|------|-------|
| Send message | POST | `/state/user/{userID}/interact` | Body: `{"action":{"type":"text","payload":"..."}}`  |
| Launch/start | POST | `/state/user/{userID}/interact` | Body: `{"action":{"type":"launch"}}` |
| Reset session | DELETE | `/state/user/{userID}` | Wipes conversation state |

**Required headers on every request:**
```
Authorization: VF.DM.<api_key>
versionID: production
Content-Type: application/json
```

**Response:** Array of trace objects. Relevant types:
- `{ type: "text", payload: { message: "..." } }` — text response
- `{ type: "speak", payload: { message: "..." } }` — voice response (same text)
- `{ type: "choice", payload: { buttons: [{name:"...", request:{...}}] } }` — quick-reply buttons
- `{ type: "end" }` — conversation ended

## Key Files

### `src/voiceflow.mjs`
- `interact(userId, action)` → `Promise<trace[]>`
- `launch(userId)` → `Promise<trace[]>` (sends launch action)
- `reset(userId)` → `Promise<void>` (DELETE session)
- `extractText(traces)` → `string` (joins all text/speak traces)

### `chat.mjs`
CLI chatbot. Run with `npm run chat`. Reads `.env`, generates random `userId`, calls `launch()`, then loops on readline input calling `interact()`.

### `server.mjs`
Express server. Run with `npm start`.
- `GET /` → serves `public/index.html`
- `POST /api/chat` body: `{userId, message}` → `{text, traces}`
- `POST /api/reset` body: `{userId}` → resets session

### `public/index.html`
Single-file chat UI. Session ID via `crypto.randomUUID()`. Calls `/api/chat` and `/api/reset`.

## Setup

```bash
# 1. Install dependencies
npm install

# 2. Configure secrets
cp .env.example .env
# Edit .env: set VOICEFLOW_API_KEY to your VF.DM.xxx key

# 3. Run CLI chatbot
npm run chat

# 4. Run web UI
npm start
# Open http://localhost:3000
```

## Getting a Voiceflow API Key
1. Go to https://creator.voiceflow.com
2. Open any project → Settings → API keys
3. Copy the key starting with `VF.DM.`
4. Paste into `.env` as `VOICEFLOW_API_KEY`

## Conventions
- ESM throughout (`"type": "module"` in package.json)
- No TypeScript — plain `.mjs` files
- No frontend build step — `public/index.html` is self-contained
- Keep the API key only in `server.mjs` (never in `public/`)
