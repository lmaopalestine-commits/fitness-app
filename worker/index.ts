import { buildPushPayload } from '@block65/webcrypto-web-push';
import { cleanConfig, dueReminders, message, validId, validSubscription, type Device, type Kind } from './logic';

interface Env {
  ASSETS: Fetcher;
  DEVICES: KVNamespace;
  VAPID_PUBLIC_KEY: string;
  VAPID_PRIVATE_KEY: string;
  VAPID_SUBJECT: string;
}

const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
const key = (id: string) => `d:${id}`;

async function readBody(req: Request): Promise<any> {
  const text = await req.text();
  if (text.length > 8000) throw new Error('too large');
  return JSON.parse(text);
}

async function send(env: Env, d: Device, kind: Kind | 'test'): Promise<number> {
  const payload = await buildPushPayload(
    { data: JSON.stringify(message(kind, d.proteinTarget)), options: { ttl: 3600, urgency: 'normal', topic: kind === 'test' ? 'test' : kind } },
    d.subscription as any,
    { subject: env.VAPID_SUBJECT, publicKey: env.VAPID_PUBLIC_KEY, privateKey: env.VAPID_PRIVATE_KEY },
  );
  const res = await fetch(d.subscription.endpoint, payload);
  if (res.status === 404 || res.status === 410) await env.DEVICES.delete(key(d.id)); // subscription gone
  return res.status;
}

async function api(req: Request, env: Env, url: URL): Promise<Response> {
  // same-origin only: the app is served from this Worker
  const origin = req.headers.get('origin');
  if (req.method !== 'GET' && origin && origin !== url.origin) return json({ error: 'forbidden' }, 403);

  if (url.pathname === '/api/vapid' && req.method === 'GET') return json({ publicKey: env.VAPID_PUBLIC_KEY });

  let b: any;
  try { b = await readBody(req); } catch { return json({ error: 'bad request' }, 400); }
  if (!validId(b?.id)) return json({ error: 'bad id' }, 400);
  const existing = await env.DEVICES.get<Device>(key(b.id), 'json');

  if (url.pathname === '/api/device') {
    if (req.method === 'DELETE') { await env.DEVICES.delete(key(b.id)); return json({ ok: true }); }
    const cfg = cleanConfig(b);
    if (!cfg) return json({ error: 'bad config' }, 400);
    if (req.method === 'PUT') {
      if (!validSubscription(b.subscription)) return json({ error: 'bad subscription' }, 400);
      const s = b.subscription;
      const d: Device = { id: b.id, subscription: { endpoint: s.endpoint, expirationTime: s.expirationTime ?? null, keys: { p256dh: s.keys.p256dh, auth: s.keys.auth } }, ...cfg, updatedAt: Date.now() };
      await env.DEVICES.put(key(b.id), JSON.stringify(d));
      return json({ ok: true });
    }
    if (req.method === 'PATCH') {
      if (!existing) return json({ error: 'not registered' }, 404);
      const next: Device = { ...existing, ...cfg, updatedAt: Date.now() };
      const same = JSON.stringify({ ...existing, updatedAt: 0 }) === JSON.stringify({ ...next, updatedAt: 0 });
      if (!same) await env.DEVICES.put(key(b.id), JSON.stringify(next)); // save KV writes when nothing changed
      return json({ ok: true });
    }
  }
  if (url.pathname === '/api/test' && req.method === 'POST') {
    if (!existing) return json({ error: 'not registered' }, 404);
    const status = await send(env, existing, 'test');
    return json({ ok: status < 300, status }, status < 300 ? 200 : 502);
  }
  return json({ error: 'not found' }, 404);
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    if (url.pathname.startsWith('/api/')) return api(req, env, url);
    return env.ASSETS.fetch(req);
  },

  async scheduled(controller: ScheduledController, env: Env, ctx: ExecutionContext) {
    let cursor: string | undefined;
    do {
      const page = await env.DEVICES.list({ prefix: 'd:', cursor });
      for (const k of page.keys) {
        const d = await env.DEVICES.get<Device>(k.name, 'json');
        if (!d) continue;
        for (const kind of dueReminders(d, controller.scheduledTime)) ctx.waitUntil(send(env, d, kind).catch(() => 0));
      }
      cursor = page.list_complete ? undefined : page.cursor;
    } while (cursor);
  },
};
