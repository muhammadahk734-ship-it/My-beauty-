import { $, $$ } from '../js/ui.js';
import { applyTierCode } from './discount.js';

/**
 * "Buy more, save more" quantity offer on the product page ([data-offer] in hc-main-product).
 * Picking a tier sets the quantity box; changing the quantity picks the best tier it reaches.
 * After Add to Cart (the 'hc:added' event from product.js) the tier's discount code is applied.
 */
export function initOffer(cartApi) {
  const root = $('[data-offer]');
  if (!root) return;
  const section = root.closest('section') || document;
  const qty = $('[data-qty]', section);
  const fmt = cartApi.formatMoney;
  const tiers = $$('[data-offer-tier]', root).map((input) => ({
    input,
    card: input.closest('.pdp-offer-tier'),
    qty: Number(input.dataset.offerQty),
    pct: Number(input.dataset.pct) || 0,
    code: input.dataset.code || '',
  }));
  if (!tiers.length || !qty) return;
  const known = tiers.filter((t) => t.code).map(({ code, pct }) => ({ code, pct }));
  let price = Number(root.dataset.price) || 0;
  const ship = Number(root.dataset.ship) || 0;

  // Best tier reached by n units (highest tier qty <= n).
  const tierFor = (n) => [...tiers].sort((a, b) => b.qty - a.qty).find((t) => n >= t.qty) || null;

  function renderPrices() {
    tiers.forEach((t) => {
      const full = price * t.qty;
      const pay = Math.round((full * (100 - t.pct)) / 100);
      $('[data-offer-total]', t.card).textContent = fmt(pay);
      const was = $('[data-offer-was]', t.card);
      was.hidden = !(t.pct > 0);
      was.textContent = fmt(full);
      const each = $('[data-offer-each]', t.card);
      if (each) each.textContent = t.qty > 1 ? `${fmt(Math.round(pay / t.qty))} each` : 'Standard price';
      const shipEl = $('[data-offer-ship]', t.card);
      if (shipEl) shipEl.hidden = !(ship > 0 && pay >= ship);
    });
  }

  function mark(t) {
    tiers.forEach((x) => {
      x.input.checked = x === t;
      x.card.classList.toggle('is-active', x === t);
    });
  }

  root.addEventListener('change', (e) => {
    const t = tiers.find((x) => x.input === e.target);
    if (!t) return;
    qty.value = t.qty;
    mark(t);
  });

  const fromQty = () => mark(tierFor(Number(qty.value) || 1));
  qty.addEventListener('change', fromQty);
  qty.addEventListener('input', fromQty);
  $$('[data-qty-inc], [data-qty-dec]', section).forEach((b) => b.addEventListener('click', () => setTimeout(fromQty)));

  document.addEventListener('hc:variant', (e) => {
    const v = e.detail;
    if (!v) return;
    price = v.price;
    root.hidden = !v.available;
    renderPrices();
  });

  document.addEventListener('hc:added', async (e) => {
    const t = tierFor(Number(e.detail?.qty) || 1);
    if (!t || !t.code || !t.pct) return;
    if (await applyTierCode(t.code, t.pct, known)) await cartApi.refresh?.();
  });

  // Start from the pre-selected tier.
  const start = tiers.find((t) => t.input.checked) || tiers[0];
  qty.value = start.qty;
  mark(start);
  renderPrices();
}
