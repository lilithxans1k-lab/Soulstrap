// Ko-fi calls this for every payment (set it as the webhook URL on ko-fi.com/manage/webhooks).
// The body is a form with one field, "data", holding the payment as JSON. We check Ko-fi's
// verification token, then add the time that payment buys to the buyer's Plus.
import { json, cleanEmail, validEmail, getBuyer, putBuyer, grantFor, applyGrant } from '../../lib/plus.js';

export async function onRequestPost({ request, env }) {
  if (!env.PLUS || !env.KOFI_TOKEN) return json({ error: 'Plus is not set up on the server yet' }, 503);
  let payment;
  try {
    const type = request.headers.get('content-type') || '';
    if (type.includes('application/json')) {
      const body = await request.json();
      payment = typeof body.data === 'string' ? JSON.parse(body.data) : body.data || body;
    } else {
      const form = await request.formData();
      payment = JSON.parse(String(form.get('data') || '{}'));
    }
  } catch {
    return json({ error: 'Unreadable payment' }, 400);
  }
  // Ko-fi's token proves the call is really from Ko-fi. A wrong token gets a 403 and nothing is stored.
  if (!payment || payment.verification_token !== env.KOFI_TOKEN) return json({ error: 'Bad token' }, 403);

  const grant = grantFor(payment, env);
  if (!grant) return json({ ok: true, note: 'Not a Plus payment' });
  const email = cleanEmail(payment.email);
  if (!validEmail(email)) return json({ ok: true, note: 'No email on the payment' });

  const id = String(payment.kofi_transaction_id || payment.message_id || '');
  const buyer = (await getBuyer(env, email)) || { email, until: null, lifetime: false, robloxId: null, payments: [] };
  if (id && buyer.payments.some((p) => p.id === id)) return json({ ok: true, note: 'Already counted' }); // Ko-fi retries
  applyGrant(buyer, grant);
  buyer.payments = [{ id, type: payment.type, amount: String(payment.amount || ''), currency: String(payment.currency || ''), at: Date.now() }, ...buyer.payments].slice(0, 60);
  await putBuyer(env, buyer);
  return json({ ok: true });
}
