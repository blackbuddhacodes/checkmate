# CheckMate — AI Brief & Asset Approval Hub

React + Tailwind (Vite). Gemini is used only to turn raw notes into a structured brief.

    npm install
    npm run dev        # http://localhost:5173
    npm test           # status-flow rules

Gemini: click ⚙. Hosted: set a proxy URL (see worker/README.md; the key stays on the proxy).
Local dev only: you may paste a direct API key (kept in localStorage). Never put a key in a VITE_ variable.

Deploy: push to `main`; .github/workflows/deploy.yml builds and publishes to GitHub Pages
(repo Settings → Pages → Source: GitHub Actions; Actions variable PROXY_URL = your Worker URL).

Status changes happen only in `src/lib/store.js` via three buttons (Submit for Review, Request Changes, Approve Asset).
`src/lib/gemini.js` cannot dispatch anything.
