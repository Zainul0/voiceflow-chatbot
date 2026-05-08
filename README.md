# Voiceflow Chatbot

A Node.js chatbot that integrates with [Voiceflow](https://www.voiceflow.com)'s Conversations API. Supports two interfaces: a browser-based web chat UI and an interactive CLI terminal chatbot.

## Features

- **Web UI** — Clean browser chat interface served by an Express backend
- **CLI chat** — Interactive terminal chatbot for quick testing
- **Session management** — Each user gets a unique session via UUID
- **Secure** — API key is kept server-side, never exposed to the browser

## Tech stack

- Node.js 18+ (ESM modules)
- Express.js — web server and API proxy
- Voiceflow Conversations API
- Vanilla JS frontend (no build step required)

## Project structure

```
├── server.mjs           # Express server — serves web UI and proxies /api/chat
├── chat.mjs             # CLI interactive chatbot
├── src/
│   └── voiceflow.mjs    # Reusable Voiceflow API client module
├── public/
│   └── index.html       # Browser chat UI (vanilla JS)
└── .env.example         # Environment variable template
```

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env` and fill in your Voiceflow credentials:
   ```bash
   cp .env.example .env
   ```
   ```
   VOICEFLOW_API_KEY=VF.DM.your_key_here
   VOICEFLOW_VERSION_ID=production
   PORT=3000
   ```

3. Run the web server:
   ```bash
   npm start
   ```
   Then open `http://localhost:3000` in your browser.

   — or run the CLI chatbot:
   ```bash
   npm run chat
   ```

## Getting your Voiceflow API key

Go to **creator.voiceflow.com** → your project → **Settings** → **API keys** and copy the `VF.DM...` key.
