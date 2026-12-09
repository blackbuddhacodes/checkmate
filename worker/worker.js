// Cloudflare Worker: holds the Gemini key server-side so the static site never sees it.
// Secrets/vars (Worker settings, NOT in code):
//   GEMINI_API_KEY  (secret)  your key
//   ALLOWED_ORIGIN  (variable) e.g. https://YOUR-USER.github.io  (comma-separate for several; add http://localhost:5173 for dev)

const MODELS = new Set(['gemini-3.5-flash-lite', 'gemini-2.5-flash', 'gemini-2.5-flash-lite', 'gemini-2.5-pro']);
const MAX_BODY = 20000; // bytes of JSON; a brief request is a few KB

const json = (obj, status, headers) =>
  new Response(JSON.stringify(obj), { status, headers: { ...headers, 'Content-Type': 'application/json' } });

export default {
  async fetch(req, env) {
    const allowed = (env.ALLOWED_ORIGIN || '').split(',').map((s) => s.trim()).filter(Boolean);
    const origin = req.headers.get('Origin') || '';
    const cors = {
      'Access-Control-Allow-Origin': allowed.includes(origin) ? origin : allowed[0] || '',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      Vary: 'Origin',
    };
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (req.method !== 'POST') return json({ error: { message: 'POST only' } }, 405, cors);
    if (!allowed.includes(origin)) return json({ error: { message: 'Origin not allowed' } }, 403, cors);
    if (!env.GEMINI_API_KEY) return json({ error: { message: 'Proxy is missing GEMINI_API_KEY' } }, 500, cors);

    const raw = await req.text();
    if (raw.length > MAX_BODY) return json({ error: { message: 'Request too large' } }, 413, cors);
    let payload;
    try {
      payload = JSON.parse(raw);
    } catch {
      return json({ error: { message: 'Invalid JSON' } }, 400, cors);
    }
    if (!MODELS.has(payload.model) || typeof payload.request !== 'object' || !payload.request) {
      return json({ error: { message: 'Model not allowed or request missing' } }, 400, cors);
    }

    const upstream = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${payload.model}:generateContent`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
        body: JSON.stringify(payload.request),
      }
    );
    return new Response(upstream.body, { status: upstream.status, headers: { ...cors, 'Content-Type': 'application/json' } });
  },
};
