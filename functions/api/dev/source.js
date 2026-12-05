// Developer-only backup of the Soulstrap source code (Admin page → Back up / Download source).
// The zip lives in a PRIVATE R2 bucket bound as SOURCE, never in this repo or the public download bucket.
// Needs the ADMIN_KEY secret (same key as the Admin page). Optional DEV_IPS: comma-separated IPs allowed in.
import { json } from '../../../lib/plus.js';

const OBJECT = 'soulstrap-source';
const TYPES = { zip: 'application/zip', rar: 'application/vnd.rar', '7z': 'application/x-7z-compressed' };
const MAX_BYTES = 95 * 1024 * 1024; // Cloudflare caps request bodies at 100 MB on the free plan

function refuse(request, env) {
  if (!env.ADMIN_KEY || !env.SOURCE) return json({ error: 'Source backup is not set up on the server yet' }, 503);
  const ips = String(env.DEV_IPS || '').split(',').map((s) => s.trim()).filter(Boolean);
  if (ips.length && !ips.includes(request.headers.get('cf-connecting-ip') || '')) return json({ error: 'Not allowed' }, 403);
  const auth = request.headers.get('authorization') || '';
  const given = new TextEncoder().encode(auth.startsWith('Bearer ') ? auth.slice(7) : '');
  const want = new TextEncoder().encode(env.ADMIN_KEY);
  if (given.length !== want.length || !crypto.subtle.timingSafeEqual(given, want)) return json({ error: 'Not allowed' }, 403);
  return null;
}

export async function onRequestGet({ request, env }) {
  const no = refuse(request, env);
  if (no) return no;
  const obj = await env.SOURCE.get(OBJECT);
  if (!obj) return json({ error: 'No source backed up yet' }, 404);
  const ext = obj.customMetadata?.ext || 'zip';
  return new Response(obj.body, {
    headers: {
      'content-type': TYPES[ext] || 'application/octet-stream',
      'content-disposition': `attachment; filename="Soulstrap-source.${ext}"`,
      'cache-control': 'no-store',
    },
  });
}

export async function onRequestPut({ request, env }) {
  const no = refuse(request, env);
  if (no) return no;
  const size = Number(request.headers.get('content-length') || 0);
  if (!size) return json({ error: 'Empty upload' }, 400);
  if (size > MAX_BYTES) return json({ error: 'Too big' }, 413);
  const name = decodeURIComponent(request.headers.get('x-file-name') || 'source.zip');
  const ext = (name.split('.').pop() || '').toLowerCase();
  if (!TYPES[ext]) return json({ error: 'Upload a .zip, .rar or .7z' }, 400);
  await env.SOURCE.put(OBJECT, request.body, { httpMetadata: { contentType: TYPES[ext] }, customMetadata: { ext } });
  return json({ ok: true, ext, bytes: size, at: new Date().toISOString() });
}
