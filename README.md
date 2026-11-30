# Free AI Toolkit

A global, open-source AI productivity workspace by **Live Media 48**. This is source code for people to run with **their own accounts and infrastructure**.

## Core principle: bring your own everything

- Each user supplies their own AI provider API key.
- Each deployer hosts the frontend and backend on infrastructure they control.
- Each deployer configures their own database, storage, authentication and integrations if/when they need them.
- This repository contains no Live Media 48 API keys, Cloudflare account credentials, hosted backend, database or shared billing.
- No account belonging to the project author is required to use the software.

## Current features

- Responsive AI chat interface\n- Quick workflows for writing, translation, proofreading, summarization, study guides, coding help and image-prompt planning\n- Browser-local text/PDF document loading, copy and AI analysis (PDF extraction uses PDF.js from cdnjs; text is only sent to your backend when you choose Ask AI)
- BYOK provider selection: OpenAI, Gemini, Anthropic Claude, Groq, OpenRouter, Mistral, DeepSeek, xAI, Cerebras, Together AI, Fireworks AI, Perplexity and custom OpenAI-compatible endpoints
- User-configured backend endpoint (not tied to the author's Cloudflare account)
- Conversation context for the current page session
- API keys held in browser memory only; cleared on reload
- No analytics, telemetry, tracking or remote key storage in this starter

## Architecture

```
User's browser
  ├── User's API key (memory only)
  └── User's configured backend URL
          └── Selected AI provider API
```

The included `worker/index.js` is an optional Cloudflare Workers-compatible backend adapter. It is sample source code only. You deploy it into **your own** account, or replace it with an adapter for another server/runtime. The project author does not host or operate it.

## Quick start

1. Fork or clone this repository.
2. Host the static frontend on any static host you control, or run it locally with a local web server.
3. Deploy the included backend adapter to infrastructure you control, or implement the documented `POST /api/chat` contract in your preferred language/runtime.
4. Open the app → API settings.
5. Select your provider, enter your own API key, model, and your own backend endpoint.

### Backend contract

The frontend sends a JSON POST request to `{YOUR_BACKEND_URL}/api/chat`:

```json
{
  "provider": "openai",
  "model": "gpt-4o-mini",
  "apiKey": "YOUR_OWN_PROVIDER_KEY",
  "baseUrl": "",
  "messages": [
    {"role": "user", "content": "Hello"}
  ]
}
```

Return JSON: `{"reply":"..."}`. Return errors as `{"error":"..."}` with an appropriate HTTP status. Your backend must validate input, enforce request-size/rate limits, use HTTPS, avoid logging secrets, and restrict CORS to your frontend origin in production.

### Node.js backend (portable self-hosting option)

A Node.js 20+ adapter is included in `server/`. It can run on a VPS, container host, or any Node-compatible platform you control:

```bash
cd server
npm start
```

Set `PORT` if your host requires a specific port. Set `ALLOWED_ORIGIN` to your frontend origin, for example `https://your-site.example`. Multiple origins can be comma-separated. The default wildcard is for local evaluation only; configure explicit origins and add rate limiting at your reverse proxy/platform before public production use. For production, do not leave wildcard CORS enabled. Put the service behind HTTPS using your host's supported reverse proxy or platform TLS.

### Optional Cloudflare Workers adapter

The included adapter in `worker/` is optional. If you choose Cloudflare, deploy it only into your own account:

```bash
npm install -g wrangler
wrangler login
cd worker
wrangler deploy
```

Set `ALLOWED_ORIGIN` to your own frontend origin for production. Cloudflare is not required by the project.

## Security and billing

- Never commit API keys, tokens, passwords or account credentials.
- The backend receives the API key so it can forward requests. Use only a backend you control and trust.
- Do not log request bodies, authorization headers or API keys.
- Provider billing, terms, rate limits and availability apply to each user's own account. The toolkit itself does not provide free provider API credits.
- This starter does not persist API keys or chat history. A deployer can add optional storage/authentication, but must disclose what is stored and obtain user consent.

## Project structure

```
.
├── index.html
├── assets/css/style.css
├── js/app.js
└── worker/
    ├── index.js
    └── wrangler.toml
```

## Roadmap

- [x] Responsive starter interface
- [x] BYOK chat and configurable user-owned backend URL
- [x] Multiple AI provider adapters
- [x] Current-session conversation context
- [ ] Writing, translation and summarization tools
- [ ] PDF and document tools
- [ ] Image generation and analysis integrations
- [ ] Coding and study tools
- [ ] User-selectable local/cloud storage adapters
- [ ] Authentication and optional database adapters
- [ ] Additional backend runtimes and deployment guides

## License

Apache License 2.0. See [LICENSE](LICENSE).

Copyright 2026 Live Media 48.
