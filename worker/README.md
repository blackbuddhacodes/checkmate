# Gemini proxy (Cloudflare Worker)

1. Cloudflare dashboard → Workers & Pages → Create → Worker → paste `worker.js` → Deploy.
2. Worker → Settings → Variables and Secrets:
   - Secret `GEMINI_API_KEY` = your key (type it here, never in the repo or in chat)
   - Variable `ALLOWED_ORIGIN` = `https://YOUR-USER.github.io` (add `,http://localhost:5173` for local dev)
3. Copy the Worker URL (`https://<name>.<you>.workers.dev`).
4. GitHub repo → Settings → Secrets and variables → Actions → **Variables** → `PROXY_URL` = that URL. (A variable, not a secret: the URL is public by design.)

Limits of this setup: the Origin check stops other websites from using your proxy from a browser, but a script
(curl) can fake the header. Set a low quota on the Gemini key in Google's console and add a Cloudflare rate-limiting
rule if you share the link widely.
