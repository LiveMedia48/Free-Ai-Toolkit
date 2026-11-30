# Free AI Toolkit

A global, open-source AI productivity workspace. Clone it, run it locally, or deploy it to infrastructure and AI accounts you control.

**Start here:** [Run instructions for Windows, macOS, Linux, WSL/Kali, Termux, VS Code, Git Bash and other terminals](docs/RUN-ANYWHERE.md).

## Run locally

Requirements: Git and Node.js 22+ (Node 24 LTS recommended).

```sh
git clone https://github.com/LiveMedia48/Free-Ai-Toolkit.git
cd Free-Ai-Toolkit/server
npm start
```

Open **http://127.0.0.1:8787**. The included Node server serves both the frontend and API; no separate frontend server or package install is required. Keep the terminal open. Stop with **Ctrl+C**.

Then open **API settings** in the app and configure your own provider, model, API key, and backend endpoint `http://127.0.0.1:8787`. Click **Test connection**, then **Save settings**. Keys are held in page memory and cleared on reload.

Detailed copy/paste steps, platform notes, testing, team setup, deployment and troubleshooting: **[docs/RUN-ANYWHERE.md](docs/RUN-ANYWHERE.md)**.

## Architecture: BYO everything

- Bring your own AI provider API key and pay the provider directly.
- Run or host the frontend/backend on infrastructure you control.
- Optional database, authentication, storage, team access or other integrations must be configured in infrastructure you own.
- No Live Media 48 API key, hosted backend, Cloudflare account, database, storage, credits or shared billing are included.
- Cloudflare Worker is an optional adapter. The portable Node.js backend is the default local run path. You may implement the same API contract in another runtime.

The local Node server binds to `127.0.0.1` by default. For remote hosting, run behind HTTPS and configure exact `ALLOWED_ORIGIN` values. See the run guide before exposing any endpoint publicly.

## Features

- Responsive AI chat with in-session conversation context.
- Provider adapters: OpenAI, Google Gemini, Anthropic Claude, Groq, OpenRouter, Mistral, DeepSeek, xAI, Cerebras, Together AI, Fireworks AI, Perplexity and custom OpenAI-compatible APIs.
- Writing, proofreading, translation, summarization, study guide and coding assistant prompts.
- Browser-local document workspace for TXT, Markdown, CSV, JSON and PDF text extraction; copy text or explicitly send it to your configured AI backend.
- OpenAI image generation and image analysis through your own backend and OpenAI key.
- API keys and chat history stay in page memory only; reloading clears them.
- No bundled analytics, telemetry, tracking, login or cloud storage.

## Tests

From the repository root:

```sh
npm test --prefix server
node --check js/app.js
node --check server/server.mjs
node --input-type=module --check < worker/index.js
```

The automated smoke tests use fake keys and validate local server behavior without making paid provider calls. GitHub Actions runs these checks and a tracked-file credential-pattern scan on pushes and pull requests. Real provider calls require your own key and may incur charges.

## Backend API

- `POST /api/chat` — text chat
- `POST /api/image` — OpenAI image generation
- `POST /api/vision` — OpenAI image analysis

The request contains the user's provider key and model. The backend forwards it to the selected provider. **Only use a backend you own and trust.** Never log API keys, authorization headers, or request bodies.

## Important limitations

- PDF.js extracts selectable PDF text. Scanned/image-only PDFs require OCR and are not OCR-processed by this app.
- Image generation uses OpenAI Images API (`gpt-image-1`); image analysis uses OpenAI vision (`gpt-4o-mini`). Access, quotas and billing depend on the user's provider account.
- The current frontend does not include user accounts, team management, shared history, database persistence, billing or rate-limit enforcement. Add those only in infrastructure you own and document your data handling.
- Provider models, API formats and account access can change. Select a currently supported model from your provider.

## Security

- Never commit API keys, tokens, passwords, private URLs, personal information or deployment credentials.
- Keep local environment files and secrets out of Git. `.gitignore` excludes common local secret files.
- CORS is not authentication. Public/team backends need HTTPS, authentication, rate limiting, quotas, firewalling and secret-safe monitoring.
- If a key is exposed, revoke it immediately. Removing it in a later commit does not make it safe from Git history or forks.

## Project structure

```
.
├── index.html
├── assets/css/style.css
├── js/app.js
├── server/
│   ├── server.mjs
│   ├── package.json
│   └── test/
├── worker/
│   ├── index.js
│   └── wrangler.toml
├── docs/
│   └── RUN-ANYWHERE.md
├── README.md
└── LICENSE
```

## Core readiness

- [x] One-command local run: frontend and Node API together
- [x] BYOK chat, provider selection, connection test and key clearing
- [x] Writing, translation, proofreading, summarization, coding and study workflows
- [x] Browser-local document extraction and explicit AI document analysis
- [x] OpenAI image generation and image analysis (BYOK)
- [x] Node backend validation tests and GitHub Actions CI
- [x] Cross-platform terminal, team deployment and troubleshooting guide
- [x] Tracked-file credential-pattern scan in CI

## Optional extensions

The core app runs without these. Teams may add integrations in infrastructure they control:

- Additional vision-provider adapters
- User-owned authentication, shared team accounts and storage
- Additional backend runtime adapters
- Provider-backed end-to-end tests (these require test credentials and may incur usage charges)

## License

Apache License 2.0. See [LICENSE](LICENSE).

Copyright 2026 Live Media 48.

## Clone with Live Media banner

To show the Live Media banner first and then Git's real clone progress, run:

```bash
curl -fsSL https://raw.githubusercontent.com/LiveMedia48/LiveMedia48-Template/main/clone-live-media.sh | bash -s -- https://github.com/LiveMedia48/REPOSITORY.git
```

Replace `REPOSITORY` with this project's name. Works in Kali Linux and Termux. This one-shot command does not install anything or change shell/system settings; it runs only the requested clone.

## LiveMedia48 clone banner (optional)

In Zsh, run:

```bash
bash install.sh
source ~/.zshrc
```

Then use the normal Git command, for example:

```bash
git clone https://github.com/LiveMedia48/Free-Ai-Toolkit.git
```

The Kali-style FIGlet banner appears only for GitHub clone URLs under the `LiveMedia48` account. Other Git commands and other repositories are unchanged. The installer adds a user-level Zsh configuration and stores its files under `~/.local/share/livemedia48-clone-banner`. The Standard font is bundled; no `figlet` package is required. To uninstall, remove the marked block from `~/.zshrc` and delete that data directory.
