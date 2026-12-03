// Links a Ko-fi purchase (by the email used on Ko-fi) to the Roblox account someone is signed in to
// in Soulstrap. A purchase links to one account; moving it is done by hand by the developer.
import { json, cleanEmail, validEmail, validUserId, getBuyer, putBuyer, status } from '../../../lib/plus.js';

export async function onRequestPost({ request, env }) {
  if (!env.PLUS) return json({ error: 'Plus is not set up on the server yet' }, 503);
  let body;
  try { body = await request.json(); } catch { return json({ error: 'Unreadable request' }, 400); }
  const email = cleanEmail(body.email);
  const userId = String(body.userId || '');
  if (!validEmail(email)) return json({ error: "That doesn't look like an email address." }, 400);
  if (!validUserId(userId)) return json({ error: 'Sign in with your Roblox account in Soulstrap first.' }, 400);

  const buyer = await getBuyer(env, email);
  if (!buyer) return json({ error: "There's no Plus purchase with that email yet. Use the email you paid with on Ko-fi. If you just paid, wait a minute and try again." }, 404);
  if (buyer.robloxId && buyer.robloxId !== userId) return json({ error: "That purchase is already linked to a different Roblox account. Message the developer on Discord to move it." }, 409);

  buyer.robloxId = userId;
  await putBuyer(env, buyer);
  await env.PLUS.put(`user:${userId}`, email);
  return json({ ok: true, ...status(buyer) });
}
