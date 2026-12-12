/**
 * Applies a tier discount code to the cart, keeping the shopper's other codes.
 * `known` is the list of tier codes this widget manages ([{code, pct}]): one of those already in the
 * cart with an equal or bigger saving is kept instead. Returns true when `code` ends up applied.
 */
export async function applyTierCode(code, pct, known = []) {
  if (!code) return false;
  const root = (window.Shopify && window.Shopify.routes && window.Shopify.routes.root) || '/';
  const call = async (path, body) => {
    const res = await fetch(`${root}${path}`, {
      method: body ? 'POST' : 'GET',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!res.ok) throw new Error('cart');
    return res.json();
  };
  const up = (c) => (c || '').toUpperCase();
  const pctOf = (c) => known.find((k) => up(k.code) === up(c))?.pct;
  try {
    const cart = await call('cart.js');
    const codes = (cart.discount_codes || []).filter((c) => c.applicable !== false).map((c) => c.code);
    if (codes.some((c) => up(c) === up(code))) return true;
    if (codes.some((c) => (pctOf(c) || 0) >= pct)) return false;
    const keep = codes.filter((c) => !pctOf(c));
    const updated = await call('cart/update.js', { discount: [...keep, code].join(',') });
    const ok = (updated.discount_codes || []).some((c) => up(c.code) === up(code) && c.applicable);
    if (!ok) await call('cart/update.js', { discount: codes.join(',') });
    return ok;
  } catch {
    return false;
  }
}
