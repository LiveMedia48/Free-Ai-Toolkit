# Run Free AI Toolkit — Any Terminal

This guide is written for people who use Windows, macOS, Linux, WSL/Kali, Android Termux, VS Code terminals, Git Bash, PowerShell, Command Prompt, or another terminal with Git and Node.js.

## What you need

- Git
- Node.js **20 or newer** (Node 22/24 LTS recommended)
- A modern browser
- An AI provider account and API key for AI features. The app has no included credits.

Install Node.js from the official download page: https://nodejs.org/en/download/ . After installing, close and reopen the terminal, then verify:

```sh
node --version
npm --version
git --version
```

If `node` or `npm` is not found, Node.js is not installed correctly or the terminal's PATH needs refreshing.

## 1. Clone the repository

Run these commands in **any terminal** (PowerShell, CMD, Git Bash, Linux/macOS shell, WSL, Termux, VS Code terminal):

```sh
git clone https://github.com/LiveMedia48/Free-Ai-Toolkit.git
cd Free-Ai-Toolkit
```

If the repository is already downloaded, open a terminal in that folder and run:

```sh
git pull
```

## 2. Start the app locally — one command

No npm packages need to be installed for the included Node backend.

```sh
cd server
npm start
```

The terminal should print a local address similar to:

```
Free AI Toolkit local app listening at http://127.0.0.1:8787
```

Open **http://127.0.0.1:8787** in your browser. The same Node process serves the website and its API, so no separate frontend server or CORS configuration is needed for local use.

Keep that terminal open while using the app. To stop it, press **Ctrl+C**.

The local server binds to `127.0.0.1` by default and is not exposed to your Wi-Fi/LAN. Do not change this for normal local use.

## 3. Connect your own AI provider

1. In the app, open **API settings**.
2. Choose your provider.
3. Enter a model name available to your account.
4. Paste your own provider API key.
5. Backend endpoint: `http://127.0.0.1:8787`.
6. Select **Test connection**. If successful, select **Save settings**.
7. Return to chat and send a message.

The API key stays in the browser page's memory and is cleared on reload. It is sent to the backend you configured and then to your chosen provider. Use only a backend you control and trust. Provider usage may cost money.

## 4. Run tests

Open a **second terminal** in the repository root (the folder containing `README.md`):

```sh
npm test --prefix server
```

Run syntax checks:

```sh
node --check js/app.js
node --check server/server.mjs
node --input-type=module --check < worker/index.js
```

Tests use fake keys and validation cases; they do not call a paid AI provider. Real chat/image/vision calls require your own key and may incur provider charges.

## 5. Terminal-specific notes

### Windows PowerShell
The commands above work as written. To open the repository in the current folder, use `cd path\to\Free-Ai-Toolkit`. If script execution policy blocks unrelated PowerShell scripts, use the Node installer from nodejs.org; this project does not require running a PowerShell install script.

### Windows Command Prompt (CMD)
Use the same `git`, `cd`, `node`, and `npm` commands. If a path contains spaces, quote it: `cd "C:\My Projects\Free-Ai-Toolkit"`.

### Git Bash, Linux, macOS, WSL, Kali
Use the standard shell commands above. If Node.js is missing, install a supported Node.js LTS version using your OS package manager or the official Node.js instructions. On WSL/Kali, run the project from the Linux filesystem when possible (for example, `~/projects/Free-Ai-Toolkit`).

### Android Termux
Install Git and Node.js in Termux first:

```sh
pkg update
pkg install git nodejs-lts
git clone https://github.com/LiveMedia48/Free-Ai-Toolkit.git
cd Free-Ai-Toolkit/server
npm start
```

If your Termux repository does not offer `nodejs-lts`, use `pkg search nodejs` and install the supported Node.js package it lists. Open `http://127.0.0.1:8787` in the phone's browser. On some Android devices, the OS may stop background processes; keep Termux active.

### VS Code terminal
Open the cloned folder in VS Code, then choose **Terminal → New Terminal**. Run the same commands. You can use PowerShell, CMD, Git Bash, or WSL as the selected terminal profile.

## 6. Team and shared deployment

This project does not include a shared author backend or shared API key. For a team:

- Each member should use their own provider API key, or the team should use an approved provider organization/project key with proper access controls and billing limits.
- Never put a provider key in Git, README files, frontend source, shared screenshots, chat messages, or a team-wide public config.
- For a shared hosted frontend, deploy the static files to a host the team owns.
- Deploy the API backend separately to infrastructure the team owns. Configure `ALLOWED_ORIGIN` to the exact frontend origin (comma-separated exact origins if needed).
- Use HTTPS for any remote deployment. Set `HOST=0.0.0.0` only in a managed server/container deployment behind HTTPS and firewall/rate limits. The default `127.0.0.1` is for local development.
- Protect public/team backend access with authentication, rate limits, quotas and monitoring that does not log keys or request bodies. CORS alone is not authentication.
- Do not share one person's browser session or API key. The app currently keeps keys and chat history in page memory only; it does not provide team accounts, shared history, or user management.


### Configure the Node backend for a remote host

For a managed VPS/container behind a reverse proxy that provides HTTPS, set the environment variables before starting Node. Use the exact public frontend origin (no path, no trailing slash) for `ALLOWED_ORIGIN`.

PowerShell:

```powershell
$env:HOST="0.0.0.0"
$env:PORT="8787"
$env:ALLOWED_ORIGIN="https://your-frontend.example"
npm start
```

Command Prompt:

```bat
set HOST=0.0.0.0
set PORT=8787
set ALLOWED_ORIGIN=https://your-frontend.example
npm start
```

Linux/macOS/WSL/Git Bash:

```sh
HOST=0.0.0.0 PORT=8787 ALLOWED_ORIGIN=https://your-frontend.example npm start
```

Replace the example origin with your real frontend domain. Do not expose the Node port directly to the public internet without HTTPS termination, firewall rules, authentication, request limits and rate limiting. Keep the server's key forwarding behavior and secret handling under your control.

## 7. Optional Cloudflare Worker

Cloudflare is optional. You can use the Node backend above or write an adapter for another platform.

For the Worker, deploy it to **your own** Cloudflare account. Configure the Worker secret/variable `ALLOWED_ORIGIN` as your exact frontend origin, then deploy from the `worker` directory with Wrangler. Never use the repository owner's account or secrets. See the root README and Cloudflare's current Wrangler documentation for account-specific deployment steps.

## Troubleshooting

- **`node` / `npm` not found:** install Node.js LTS, restart terminal, verify `node --version`.
- **Port 8787 is busy:** PowerShell: `$env:PORT=8788; npm start`. Bash: `PORT=8788 npm start`. Then open `http://127.0.0.1:8788` and use that URL as the backend endpoint.
- **Connection test fails:** confirm the app URL and backend endpoint match the port; check provider key/model, provider account access, and internet connection.
- **Provider says model not found:** use a model ID currently available to your provider account.
- **Browser CORS error on remote hosting:** configure exact `ALLOWED_ORIGIN` on the backend and redeploy/restart it. Do not set wildcard CORS on a public service.
- **PDF text is blank:** scanned PDFs need OCR; the current PDF reader extracts selectable text only.
- **Image features fail:** use OpenAI provider in settings and confirm your key/account has access to image generation/vision models.
- **API key accidentally exposed:** revoke it immediately at the provider, remove it from files/history where possible, and create a new key. Deleting a key from a commit does not make the old key safe.

## Privacy and secret checklist

Before pushing changes:

- Check that no real API keys, tokens, passwords, personal emails, phone numbers, private URLs or account identifiers were added.
- Keep `.env`, `.env.*`, `.dev.vars`, local credentials and deployment files out of Git.
- Never use a real API key for smoke tests; use fake placeholders only.
- If a secret was ever committed, revoke/rotate it first. A later cleanup commit does not remove it from Git history or forks.
