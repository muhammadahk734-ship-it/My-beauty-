import { $, $$, toast } from '../js/ui.js';

/**
 * "Complete your pack" box on the product page (sections/hc-main-product.liquid, [data-pack]).
 * The current product is always in the pack; shoppers tick the other products on or off,
 * pick a variant, and add everything in one go. data-tiers (JSON [{qty, pct, code}]) sets the
 * pack saving: the best tier the ticked count reaches is shown and its code applied to the cart.
 */
export function initPack(cartApi) {
  const root = $('[data-pack]');
  if (!root) return;
  const routeRoot = (window.Shopify && window.Shopify.routes && window.Shopify.routes.root) || '/';
  const fmt = cartApi.formatMoney;
  let tiers = [];
  try { tiers = JSON.parse(root.dataset.tiers || '[]').filter((t) => t.qty > 0 && t.pct > 0).sort((a, b) => a.qty - b.qty); } catch { tiers = []; }
  const items = $$('[data-pack-item]', root);
  const current = items.find((li) => li.hasAttribute('data-current'));
  const addBtn = $('[data-pack-add]', root);
  const addLabel = $('[data-pack-add-label]', root);

  const isOn = (li) => li === current || !!$('[data-pack-check]', li)?.checked;

  function syncVariant(li) {
    const sel = $('[data-pack-variant]', li);
    if (sel) {
      const o = sel.selectedOptions[0];
      li.dataset.variant = o.value;
      li.dataset.price = o.dataset.price;
    }
    $('[data-pack-price]', li).textContent = fmt(Number(li.dataset.price));
  }

  function totals() {
    const on = items.filter(isOn);
    const sum = on.reduce((a, li) => a + Number(li.dataset.price || 0), 0);
    const tier = [...tiers].reverse().find((t) => on.length >= t.qty) || null;
    const next = tiers.find((t) => on.length < t.qty) || null;
    const pay = tier ? Math.round((sum * (100 - tier.pct)) / 100) : sum;
    return { on, sum, pay, tier, next };
  }

  function render() {
    const t = totals();
    items.forEach((li, i) => {
      li.classList.toggle('is-on', isOn(li));
      $(`[data-pack-thumb="${i}"]`, root)?.classList.toggle('is-off', !isOn(li));
    });
    const n = t.on.length;
    $('[data-pack-count]', root).textContent = n;
    $('[data-pack-total]', root).textContent = fmt(t.pay);
    const was = $('[data-pack-was]', root);
    was.hidden = !t.tier;
    was.textContent = fmt(t.sum);
    const save = $('[data-pack-save]', root);
    const badge = $('[data-pack-badge]', root);
    if (t.tier) {
      save.hidden = false;
      save.textContent = `You save ${fmt(t.sum - t.pay)} (${t.tier.pct}% off)`;
      badge.hidden = false;
      badge.textContent = `Save ${t.tier.pct}%`;
    } else {
      save.hidden = !t.next;
      if (t.next) save.textContent = `Add ${t.next.qty - n} more to save ${t.next.pct}%`;
      badge.hidden = true;
    }
    addBtn.disabled = n < 2;
    addLabel.textContent = n < 2 ? 'Pick at least one more' : `Add ${n} items to cart`;
  }

  async function api(path, body) {
    const res = await fetch(`${routeRoot}${path.replace(/^\//, '')}`, {
      method: body ? 'POST' : 'GET',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await res.json().catch(() => ({}));
    if (res.status === 429) throw new Error('The store is busy — please try again in a moment');
    if (!res.ok) throw new Error(data.description || data.message || 'Could not add the pack — please try again');
    return data;
  }

  async function add() {
    const t = totals();
    if (t.on.length < 2) return;
    addBtn.disabled = true;
    addLabel.textContent = 'Adding…';
    try {
      await api('/cart/add.js', { items: t.on.map((li) => ({ id: Number(li.dataset.variant), quantity: 1 })) });
      let applied = false;
      if (t.tier?.code) {
        // Keep the shopper's other codes. If a bigger pack/Atelier code is already there, keep that instead.
        const cart = await api('/cart.js');
        const codes = (cart.discount_codes || []).map((c) => c.code);
        const tierPct = (code) => tiers.find((x) => (x.code || '').toUpperCase() === code.toUpperCase())?.pct;
        const better = codes.some((c) => (tierPct(c) || 0) >= t.tier.pct && c.toUpperCase() !== t.tier.code.toUpperCase());
        if (!better) {
          const keep = codes.filter((c) => !tierPct(c));
          const updated = await api('/cart/update.js', { discount: [...keep, t.tier.code].join(',') });
          applied = (updated.discount_codes || []).some((c) => c.code.toUpperCase() === t.tier.code.toUpperCase() && c.applicable);
          if (!applied) await api('/cart/update.js', { discount: codes.join(',') });
        }
      }
      await cartApi.refresh?.();
      cartApi.openDrawer?.(addBtn);
      toast(applied ? `Pack added — ${t.tier.pct}% off applied` : 'Pack added to your cart');
    } catch (e) {
      toast(e.message || 'Could not add the pack — please try again');
    } finally {
      render();
    }
  }

  root.addEventListener('change', (e) => {
    const li = e.target.closest('[data-pack-item]');
    if (li && e.target.matches('[data-pack-variant]')) syncVariant(li);
    render();
  });
  addBtn.addEventListener('click', add);

  // The current item follows the variant picked above.
  document.addEventListener('hc:variant', (e) => {
    const v = e.detail;
    if (!current || !v) return;
    current.dataset.variant = v.id;
    current.dataset.price = v.price;
    syncVariant(current);
    root.hidden = !v.available;
    render();
  });

  items.forEach(syncVariant);
  render();
  root.classList.add('is-ready');
}
