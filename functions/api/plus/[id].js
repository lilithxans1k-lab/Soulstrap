// Does this Roblox account have Plus? Answers only yes/no, lifetime, and until when. Never the email.
import { json, validUserId, getBuyer, status, DEVELOPER_IDS } from '../../../lib/plus.js';

export async function onRequestGet({ params, env }) {
  const id = String(params.id || '');
  if (!validUserId(id)) return json({ error: 'Bad user ID' }, 400);
  if (DEVELOPER_IDS.includes(id)) return json({ plus: true, lifetime: true, until: null });
  if (!env.PLUS) return json({ plus: false, lifetime: false, until: null });
  const email = await env.PLUS.get(`user:${id}`);
  const buyer = email ? await getBuyer(env, email) : null;
  return json(status(buyer));
}
