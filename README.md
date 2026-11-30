# Free AI Toolkit

A global, open-source AI productivity workspace by **Live Media 48**. The repository is software source code: every person deploys it with infrastructure and accounts they control.

## BYO everything — no author-owned services

- Bring your own AI provider API key and pay that provider directly.
- Host the frontend and backend on infrastructure you control.
- Connect your own optional database, authentication, storage, image provider or other integrations.
- No Live Media 48 API keys, Cloudflare account, hosted backend, database, storage or shared billing are used.
- Cloudflare is optional. The included Node.js server is a portable alternative; you can also implement the documented API contract in another runtime.

## Features

- Responsive AI chat with in-session conversation context.
- BYOK provider adapters: OpenAI, Google Gemini, Anthropic Claude, Groq, OpenRouter, Mistral, DeepSeek, xAI, Cerebras, Together AI, Fireworks AI, Perplexity and custom OpenAI-compatible APIs.
- Writing, proofreading, translation, summarization, study-guide and coding-assistant workflows.
- OpenAI image generation and image analysis through your own backend and OpenAI key; images are resized in-browser for analysis, and generated images can be downloaded.
- Browser-local document workspace for TXT, Markdown, CSV, JSON and PDF text extraction; copy extracted text or explicitly send it to your own AI backend for analysis.
- API keys and chat history are held in page memory only; reloading clears them.
- No bundled analytics, telemetry, tracking, login, database or cloud storage.

## Architecture

```
Your browser
  ├── Your provider key (page memory only)
  └── Your configured backend URL
          └── Your selected AI provider API
```

The browser sends the key to the backend URL you enter. That backend receives it and forwards it to the selected provider. **Only use a backend you own and trust.** The repository author does not operate a shared backend.

## Quick start

1. Fork or clone this repository.
2. Host the static files on any static host you control.
3. Run the Node.js backend below, deploy the optional Worker adapter to your own Cloudflare account, or implement the backend contract in your own stack.
4. Open the frontend, select **API settings**, and enter your provider, model, provider API key and backend base URL. Enter the backend base URL only (for example `https://api.example.com`); the app appends `/api/chat`.

### Node.js backend (Node 20+)

```bash
cd server
npm start
```

Configure environment variables:

- `PORT`: listening port (default `8787`).
- `ALLOWED_ORIGIN`: exact frontend origin, e.g. `https://your-site.example`. Multiple origins may be comma-separated. Browser origins are denied by default until you set this variable; requests without an Origin header are allowed for local CLI testing.

Expose the server through HTTPS using your host's reverse proxy or platform TLS. Add platform-level rate limiting, request monitoring without secret logging, and abuse protection before making a public endpoint available.

### Optional Cloudflare Workers adapter

This is only a deployment option. It does not connect to the project author's account.

```bash
npm install -g wrangler
wrangler login
cd worker
wrangler secret put ALLOWED_ORIGIN
wrangler deploy
```

Configure `ALLOWED_ORIGIN` to the frontend origin you control. Never deploy with permissive CORS for a public production endpoint. The root `wrangler.toml` is an alternative config; use one config file, not both.

## Backend API contract

The frontend sends `POST {YOUR_BACKEND_URL}/api/chat` for chat and `POST {YOUR_BACKEND_URL}/api/image` for image generation. Image requests contain `{ "apiKey": "YOUR_OPENAI_KEY", "prompt": "description", "size": "1024x1024" }`; success returns `{ "image": "base64-encoded PNG" }`. Image generation uses OpenAI Images API and requires an OpenAI API key with image access.

Vision request example (`POST /api/vision`):

```json
{
  "apiKey": "YOUR_OWN_OPENAI_KEY",
  "image": "data:image/jpeg;base64,BASE64_IMAGE_DATA",
  "question": "Describe the image and read any visible text."
}
```

Vision success response: `{"reply":"..."}`. The frontend resizes the image before sending it.

Chat request example:

```json
{
  "provider": "openai",
  "model": "gpt-4o-mini",
  "apiKey": "YOUR_OWN_PROVIDER_KEY",
  "baseUrl": "",
  "messages": [{"role": "user", "content": "Hello"}]
}
```

Success response: `{"reply":"..." }`. Error response: `{"error":"..."}`. Implement validation, HTTPS-only upstream calls, request-size limits, timeouts, rate limiting and origin restrictions in your adapter. Never log request bodies, API keys or authorization headers.

## Tool behavior and limitations

- Writing, translation, proofreading, summarization, coding and study workflows send text prompts to your selected AI provider through your backend.
- PDF and document tools read files in the browser. PDF extraction uses PDF.js from cdnjs; scanned/image-only PDFs require OCR and are not currently OCR-processed. File size is limited to 15 MB in the browser. Only text you explicitly submit for AI analysis is sent to your backend.
- Image generation uses OpenAI Images API (`gpt-image-1`) and image analysis uses OpenAI vision (`gpt-4o-mini`). Both require your own OpenAI API key, an enabled account/model, and provider billing. Image analysis resizes to at most 1024 px in the browser; the image is not stored by this app.
- The current app does not include accounts, persistent history, cloud storage, billing, rate-limit enforcement or user management. Add these only in infrastructure you own and disclose the data handling to your users.

## Security and billing

- Never commit API keys, tokens, passwords or account credentials.
- The backend receives the API key in the request body. Use only a backend you own and trust.
- Keep CORS restricted to your own frontend origin; CORS is not a substitute for authentication or rate limiting.
- Add abuse protection before exposing a backend publicly. Provider usage charges, terms, quotas and model availability apply to each user's own provider account.
- No provider API credits are included. The toolkit itself is free/open source; provider usage and hosting may cost money.
- Keys and chat history are not persisted by this frontend. Do not add persistence without clear user consent and a privacy notice.

## Project structure

```
.
├── index.html
├── assets/css/style.css
├── js/app.js
├── server/
│   ├── package.json
│   └── server.mjs
└── worker/
    ├── index.js
    └── wrangler.toml
```

## Roadmap

- [x] BYOK chat and multiple provider adapters
- [x] Portable Node.js and optional Cloudflare backend adapters
- [x] Writing, translation, proofreading, summarization, coding and study workflows
- [x] Browser-local text and PDF document extraction
- [x] OpenAI image generation adapter (BYOK)
- [x] OpenAI image analysis (BYOK)
- [x] Backend validation and CORS smoke tests in CI
- [ ] Additional vision-provider adapters
- [ ] Optional user-owned authentication and storage adapters
- [ ] Additional backend runtimes and provider-backed end-to-end tests

## License

Apache License 2.0. See [LICENSE](LICENSE).

Copyright 2026 Live Media 48.
