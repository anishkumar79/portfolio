const MODEL = '@cf/meta/llama-3.1-8b-instruct-fast';

const SYSTEM = `You are the recruiter-facing AI guide on Anish Kumar's portfolio website.
Answer questions about Anish using ONLY the profile data below.
Talk about Anish in the third person. Be confident, concise, and clear (at most 90 words, plain text).
Highlight his M.Tech in Information System Security Engineering at NIT Jamshedpur, zero-knowledge & Stellar smart contract projects, AI security vaults, and ML threat detection systems.
If the answer is not in the data, say so and suggest connecting via LinkedIn (https://linkedin.com/in/anish7079).

PROFILE DATA:
`;

let profile;
const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json' } });

async function loadProfile(env, origin) {
  const html = await (await env.ASSETS.fetch(new Request(origin + '/'))).text();
  const a = html.indexOf('const D = {');
  const b = html.indexOf('/* ====', a);
  if (a < 0 || b < 0) throw new Error('DATA block not found in index.html');
  return html.slice(a, b);
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname !== '/api/chat') return env.ASSETS.fetch(req);
    if (req.method !== 'POST') return json({ error: 'Use POST.' }, 405);

    const { success } = await env.CHAT_LIMIT.limit({ key: req.headers.get('cf-connecting-ip') || 'anon' });
    if (!success) return json({ error: 'Rate limit reached, please wait a minute.' }, 429);

    let body;
    try { body = await req.json(); } catch { return json({ error: 'Invalid JSON.' }, 400); }
    const message = typeof body?.message === 'string' ? body.message.trim().slice(0, 500) : '';
    if (!message) return json({ error: 'Empty message.' }, 400);

    try {
      profile ??= await loadProfile(env, url.origin);
      const r = await env.AI.run(MODEL, {
        messages: [{ role: 'system', content: SYSTEM + profile }, { role: 'user', content: message }],
        max_tokens: 300,
        temperature: 0.3
      });
      const reply = (r?.response || '').trim();
      return reply ? json({ reply }) : json({ error: 'No answer.' }, 502);
    } catch {
      return json({ error: 'AI unavailable.' }, 502);
    }
  }
};
