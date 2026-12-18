import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import worker from '../src/worker.js';

const html = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');

function mockEnv(overrides = {}) {
  return {
    ASSETS: { fetch: async () => new Response(html, { headers: { 'content-type': 'text/html' } }) },
    CHAT_LIMIT: { limit: async () => ({ success: true }) },
    AI: { run: async () => ({ response: 'Anish Kumar is an M.Tech Security Engineering student at NIT Jamshedpur.' }) },
    ...overrides
  };
}

test('serves index.html on GET /', async () => {
  const res = await worker.fetch(new Request('https://example.com/'), mockEnv());
  assert.equal(res.status, 200);
  const body = await res.text();
  assert.match(body, /Anish Kumar/);
  assert.match(body, /Veilcred/);
  assert.match(body, /SecurePay: EscrowX/);
});

test('rejects non-POST on /api/chat', async () => {
  const res = await worker.fetch(new Request('https://example.com/api/chat', { method: 'GET' }), mockEnv());
  assert.equal(res.status, 405);
});

test('returns AI reply on POST /api/chat', async () => {
  const res = await worker.fetch(
    new Request('https://example.com/api/chat', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ message: 'Who is Anish?' })
    }),
    mockEnv()
  );
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.match(data.reply, /NIT Jamshedpur/);
});
