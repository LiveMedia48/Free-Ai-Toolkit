# Free AI Toolkit

A free, open-source AI productivity workspace by **Live Media 48**. Bring your own API key (BYOK) and connect supported AI providers through your own Cloudflare Worker.

> This project is under active development. The first release focuses on AI chat and a secure-by-design BYOK request flow.

## Features

- AI chat interface with provider and model selection
- Bring your own API key
- OpenAI-compatible providers (OpenAI, Groq, OpenRouter, and compatible custom endpoints)
- Anthropic Claude API
- Google Gemini API
- API keys are kept in page memory and are not written to this repository or browser storage
- Cloudflare Worker proxy; the Worker forwards the key to the selected provider and does not intentionally persist or log it
- Responsive HTML, CSS, and vanilla JavaScript frontend

## Important: API keys and costs

- You supply and control your own provider API key.
- The selected AI provider's terms, rate limits, and billing apply. "Free AI Toolkit" does not mean every provider API is free.
- Do not share your API key or deploy this app on a device/account you do not trust.
- The Worker receives the key to forward the request. Do not add request-body/header logging or analytics that capture secrets.
- Keys are held in page memory only. Reloading the page clears the key.

## Run locally

1. Clone this repository.
2. Open `index.html` in a modern browser, or serve the folder with a local static server.
3. Deploy the Worker in `worker/` and enter its URL in the app's **Worker URL** field.

Some browsers restrict requests from a `file://` page. A local web server is recommended.

## Deploy the Cloudflare Worker

Install Wrangler and authenticate with Cloudflare:

```bash
npm install -g wrangler
wrangler login
```

From the repository root:

```bash
cd worker
wrangler deploy
```

Copy the deployed Worker URL into the app. For production, configure an allowed frontend origin in `worker/wrangler.toml` or your Worker environment.

## Supported provider settings

| Provider | API type | Example model |
|---|---|---|
| OpenAI | OpenAI-compatible | `gpt-4o-mini` |
| Groq | OpenAI-compatible | `llama-3.3-70b-versatile` |
| OpenRouter | OpenAI-compatible | `openai/gpt-4o-mini` |
| Custom | OpenAI-compatible | Provider-specific |
| Anthropic | Messages API | `claude-3-5-haiku-latest` |
| Google Gemini | generateContent API | `gemini-2.0-flash` |

Provider model names and availability can change. Use a model currently enabled for your API account.

## Project structure

```
.
├── index.html
├── assets/
│   └── css/
│       └── style.css
├── js/
│   └── app.js
└── worker/
    ├── index.js
    └── wrangler.toml
```

## Roadmap

- [x] Responsive starter interface
- [x] BYOK AI chat through a Cloudflare Worker
- [ ] Conversation history (local, user-controlled)
- [ ] Writing tools: summarize, rewrite, translate, grammar
- [ ] Study tools: notes, quizzes, flashcards
- [ ] Document tools and PDF workflows
- [ ] Image tools
- [ ] Provider connection test and model discovery
- [ ] Usage and privacy controls

## License

Apache License 2.0. See [LICENSE](LICENSE).

Copyright 2026 Live Media 48.
