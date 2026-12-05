// Soulstrap Plus: who has paid, and until when. Stored in the PLUS key-value namespace.
//   buyer:<email>  -> { email, until, lifetime, robloxId, payments: [...] }
//   user:<robloxId> -> <email>
// Payments come from Ko-fi (see api/kofi.js). People link a purchase to their Roblox account from inside
// Soulstrap (api/plus/claim.js); the app then asks api/plus/<id> whether that account has Plus.
// Only the email Ko-fi gives us and the Roblox user ID are kept. Never anything else.

// Roblox accounts that count as the developer (admin + lifetime Plus).
export const DEVELOPER_IDS = ['7473617', '5070674074'];
const DAY = 86400000;
export const MONTH_DAYS = 31 + 3; // a few days' grace so a renewal that comes in late doesn't drop Plus
export const YEAR_DAYS = 366 + 3;

export const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
});

export const cleanEmail = (e) => String(e || '').trim().toLowerCase();
export const validEmail = (e) => /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/.test(e);
export const validUserId = (id) => /^\d{1,15}$/.test(String(id || ''));

export async function getBuyer(env, email) {
  return (await env.PLUS.get(`buyer:${email}`, 'json')) || null;
}
export async function putBuyer(env, buyer) {
  await env.PLUS.put(`buyer:${buyer.email}`, JSON.stringify(buyer));
}

export function status(buyer, now = Date.now()) {
  if (!buyer) return { plus: false, lifetime: false, until: null };
  const active = buyer.lifetime || (buyer.until && buyer.until > now);
  return { plus: !!active, lifetime: !!buyer.lifetime, until: buyer.lifetime ? null : buyer.until || null };
}

// What a Ko-fi payment is worth. Shop items are told apart by their link code when set in the
// project's settings (PLUS_YEAR_CODE / PLUS_LIFETIME_CODE), otherwise by the amount paid.
export function grantFor(payment, env = {}) {
  const amount = Number(payment.amount) || 0;
  const codes = (payment.shop_items || []).map((i) => String(i.direct_link_code || '').toLowerCase());
  const lifetimeCode = String(env.PLUS_LIFETIME_CODE || '').toLowerCase();
  const yearCode = String(env.PLUS_YEAR_CODE || '').toLowerCase();
  if (payment.type === 'Shop Order') {
    if (lifetimeCode && codes.includes(lifetimeCode)) return { lifetime: true };
    if (yearCode && codes.includes(yearCode)) return { days: YEAR_DAYS };
    if (!lifetimeCode && !yearCode) {
      if (amount >= 60) return { lifetime: true };
      if (amount >= 10) return { days: YEAR_DAYS };
    }
    return null;
  }
  if (payment.type === 'Subscription' || payment.is_subscription_payment) {
    // One month per membership payment; a bigger tier (if ever added) still only buys its month.
    return amount >= 1 ? { days: MONTH_DAYS } : null;
  }
  return null; // tips and commissions don't give Plus
}

export function applyGrant(buyer, grant, now = Date.now()) {
  if (grant.lifetime) buyer.lifetime = true;
  else buyer.until = Math.max(buyer.until || 0, now) + grant.days * DAY;
  return buyer;
}
