import { $, $$, open, toast } from '../js/ui.js';

/* Shopify AJAX cart (real cart, real checkout). Prices from Shopify are in cents. */
export function initShopifyCart(settings) {
  const drawer = $('#cart-drawer');
  if (!drawer) return {};
  const routes = settings.routes || {};
  const root = (routes.cart || '/cart').replace(/\/cart$/, '');
  const threshold = Number(settings.freeShippingThreshold) || 0;
  const list = $('[data-cart-items]', drawer);
  const tpl = $('#cart-item-template');
  let cart = null;

  const fmt = (cents) => {
    const fmtStr = settings.moneyFormat || '$' + '{{amount}}';
    const n = cents / 100;
    const two = n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return fmtStr
      .replace(/\{\{\s*(\w+)\s*\}\}/, (_, k) => {
        if (k === 'amount_no_decimals') return Math.round(n).toLocaleString('en-US');
        if (k === 'amount_with_comma_separator') return n.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        if (k === 'amount_no_decimals_with_comma_separator') return Math.round(n).toLocaleString('de-DE');
        return two;
      })
      .replace(/<[^>]*>/g, '');
  };

  async function api(path, body) {
    const res = await fetch(`${root}${path}`, {
      method: body ? 'POST' : 'GET',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.description || data.message || 'Cart error');
    return data;
  }

  function render() {
    if (!cart) return;
    $$('[data-cart-count]').forEach((el) => { el.textContent = cart.item_count; });
    list.replaceChildren(...cart.items.map((item) => {
      const li = tpl.content.firstElementChild.cloneNode(true);
      if (item.image) {
        const img = new Image();
        img.src = item.image + (item.image.includes('?') ? '&' : '?') + 'width=160';
        img.alt = ''; img.width = 80; img.height = 107; img.loading = 'lazy';
        img.className = 'w-full h-full object-cover';
        $('[data-ci-media]', li).append(img);
      }
      const name = $('[data-ci-name]', li);
      name.textContent = item.product_title;
      name.href = item.url;
      const variant = item.variant_title && item.variant_title !== 'Default Title' ? item.variant_title : '';
      const vEl = $('[data-ci-variant]', li);
      vEl.textContent = variant;
      vEl.hidden = !variant;
      const bundle = item.properties && item.properties.Bundle;
      const bEl = $('[data-ci-bundle]', li);
      if (bEl) { bEl.hidden = !bundle; if (bundle) $('span', bEl).textContent = bundle; }
      $('[data-ci-price]', li).textContent = fmt(item.final_price);
      $('[data-ci-qty]', li).textContent = item.quantity;
      $('[data-ci-line]', li).textContent = fmt(item.final_line_price);
      const dec = $('[data-ci-dec]', li), inc = $('[data-ci-inc]', li), rem = $('[data-ci-remove]', li);
      dec.setAttribute('aria-label', `Decrease quantity of ${item.product_title}`);
      inc.setAttribute('aria-label', `Increase quantity of ${item.product_title}`);
      rem.setAttribute('aria-label', `Remove ${item.product_title}`);
      dec.addEventListener('click', () => change(item.key, item.quantity - 1));
      inc.addEventListener('click', () => change(item.key, item.quantity + 1));
      rem.addEventListener('click', () => change(item.key, 0));
      return li;
    }));
    const empty = cart.item_count === 0;
    $('[data-cart-empty]', drawer).hidden = !empty;
    list.hidden = empty;
    $('[data-cart-footer]', drawer).hidden = empty;
    $('[data-cart-subtotal]', drawer).textContent = fmt(cart.total_price);
    const saved = cart.total_discount || 0;
    const sEl = $('[data-cart-savings]', drawer);
    if (sEl) {
      sEl.hidden = !saved;
      const codes = (cart.discount_codes || []).filter((c) => c.applicable).map((c) => c.code);
      $('[data-cart-savings-label]', sEl).textContent = codes.length ? `Savings (${codes.join(', ')})` : 'Savings';
      $('[data-cart-savings-amount]', sEl).textContent = `−${fmt(saved)}`;
    }
    const subtotal = cart.total_price;
    $('[data-ship]', drawer).hidden = !threshold || empty;
    if (threshold) {
      const pct = Math.min(100, Math.round((subtotal / threshold) * 100));
      $('[data-ship-fill]', drawer).style.width = `${pct}%`;
      $('[data-ship-bar]', drawer).setAttribute('aria-valuenow', pct);
      $('[data-ship-text]', drawer).textContent = subtotal >= threshold
        ? 'You’ve unlocked free express shipping.'
        : `You’re ${fmt(threshold - subtotal)} away from free express shipping.`;
    }
  }

  async function refresh() {
    try { cart = await api('/cart.js'); render(); } catch { /* keep the server-rendered count */ }
  }

  async function change(key, quantity) {
    try {
      cart = await api('/cart/change.js', { id: key, quantity: Math.max(0, Math.min(quantity, 99)) });
      render();
    } catch (e) { toast(e.message); }
    if (quantity <= 0) $('[data-drawer-close][aria-label]', drawer)?.focus();
  }

  /** Adds a variant to the Shopify cart, refreshes the drawer and opens it. Throws on failure. */
  async function addToCart(variantId, quantity, name, opener) {
    await api('/cart/add.js', { items: [{ id: variantId, quantity }] });
    cart = await api('/cart.js');
    render();
    toast(`${name || 'Item'} added to cart`);
    open(drawer, opener);
  }

  async function add(btn) {
    const label = $('[data-label]', btn);
    btn.disabled = true;
    if (label) label.textContent = 'Adding…';
    let ok = false;
    try {
      await addToCart(Number(btn.dataset.addToCart), 1, btn.dataset.name, btn);
      ok = true;
    } catch (e) {
      toast(e.message || 'Could not add to cart');
    } finally {
      btn.disabled = false;
      if (label) label.textContent = ok ? 'Added ✓' : 'Add to Cart';
      if (ok) {
        btn.classList.add('is-added');
        setTimeout(() => { btn.classList.remove('is-added'); if (label) label.textContent = 'Add to Cart'; }, 1800);
      }
    }
  }

  document.addEventListener('click', (e) => {
    const addBtn = e.target.closest('[data-add-to-cart]');
    if (addBtn) { e.preventDefault(); add(addBtn); return; }
    const soon = e.target.closest('[data-coming-soon]');
    if (soon) { toast(`${soon.dataset.comingSoon} is coming soon`); return; }
    const opener = e.target.closest('[data-cart-open]');
    if (opener) { open(drawer, opener); refresh(); }
  });
  refresh();
  return {
    formatMoney: fmt,
    addToCart,
    /** Re-reads the cart and redraws the drawer and counts (after another module changed the cart). */
    refresh,
    openDrawer: (opener) => open(drawer, opener),
  };
}
