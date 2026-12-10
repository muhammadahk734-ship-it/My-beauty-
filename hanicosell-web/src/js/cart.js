import { $, $$, open, toast } from './ui.js';

const KEY = 'hanicosell:cart:v1';
let byId = {};

function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(raw) ? raw.filter((i) => byId[i.id] && Number.isInteger(i.qty) && i.qty > 0) : [];
  } catch { return []; }
}
function save(items) {
  try { localStorage.setItem(KEY, JSON.stringify(items)); } catch { /* storage unavailable: cart lives for this visit only */ }
}

export function initCart(settings) {
  const drawer = $('#cart-drawer');
  if (!drawer) return;
  byId = Object.fromEntries((settings.products || []).map((p) => [p.id, p]));
  const fmt = (n) => new Intl.NumberFormat(settings.locale || 'en-US', { style: 'currency', currency: settings.currency || 'USD' }).format(n);
  const threshold = Number(settings.freeShippingThreshold) || 0;
  const list = $('[data-cart-items]', drawer);
  const tpl = $('#cart-item-template');
  let items = load();

  const media = (id) => {
    const img = $(`[data-product="${id}"] img`);
    if (!img) return null;
    const clone = new Image();
    clone.src = img.currentSrc || img.src;
    clone.alt = '';
    clone.width = 80; clone.height = 107;
    clone.className = 'w-full h-full object-cover';
    return clone;
  };

  function render() {
    const count = items.reduce((n, i) => n + i.qty, 0);
    const subtotal = items.reduce((n, i) => n + byId[i.id].price * i.qty, 0);
    $$('[data-cart-count]').forEach((el) => { el.textContent = count; });

    list.replaceChildren(...items.map((i) => {
      const p = byId[i.id];
      const li = tpl.content.firstElementChild.cloneNode(true);
      const m = media(p.id);
      if (m) $('[data-ci-media]', li).append(m);
      $('[data-ci-name]', li).textContent = p.name;
      $('[data-ci-price]', li).textContent = fmt(p.price);
      $('[data-ci-qty]', li).textContent = i.qty;
      $('[data-ci-line]', li).textContent = fmt(p.price * i.qty);
      $('[data-ci-dec]', li).addEventListener('click', () => setQty(p.id, i.qty - 1));
      $('[data-ci-inc]', li).addEventListener('click', () => setQty(p.id, i.qty + 1));
      $('[data-ci-remove]', li).addEventListener('click', () => setQty(p.id, 0));
      $('[data-ci-dec]', li).setAttribute('aria-label', `Decrease quantity of ${p.name}`);
      $('[data-ci-inc]', li).setAttribute('aria-label', `Increase quantity of ${p.name}`);
      $('[data-ci-remove]', li).setAttribute('aria-label', `Remove ${p.name}`);
      return li;
    }));

    const empty = items.length === 0;
    $('[data-cart-empty]', drawer).hidden = !empty;
    list.hidden = empty;
    $('[data-cart-footer]', drawer).hidden = empty;
    $('[data-cart-subtotal]', drawer).textContent = fmt(subtotal);

    const ship = $('[data-ship]', drawer);
    ship.hidden = !threshold || empty;
    if (threshold) {
      const pct = Math.min(100, Math.round((subtotal / threshold) * 100));
      $('[data-ship-fill]', drawer).style.width = `${pct}%`;
      $('[data-ship-bar]', drawer).setAttribute('aria-valuenow', pct);
      $('[data-ship-text]', drawer).textContent = subtotal >= threshold
        ? 'You’ve unlocked free express shipping.'
        : `You’re ${fmt(threshold - subtotal)} away from free express shipping.`;
    }
  }

  function setQty(id, qty) {
    const prevFocusId = document.activeElement?.closest?.('li') ? id : null;
    if (qty <= 0) items = items.filter((i) => i.id !== id);
    else items = items.map((i) => (i.id === id ? { ...i, qty: Math.min(qty, 99) } : i));
    save(items);
    render();
    if (prevFocusId && qty <= 0) $('[data-drawer-close]', drawer.querySelector('[role="dialog"]'))?.focus();
  }

  function add(id, btn) {
    if (!byId[id]) return;
    const found = items.find((i) => i.id === id);
    items = found ? items.map((i) => (i.id === id ? { ...i, qty: Math.min(i.qty + 1, 99) } : i)) : [...items, { id, qty: 1 }];
    save(items);
    render();
    toast(`${byId[id].name} added to cart`);
    open(drawer, btn);
  }

  document.addEventListener('click', (e) => {
    const addBtn = e.target.closest('[data-add-to-cart]');
    if (addBtn) { add(addBtn.dataset.addToCart, addBtn); return; }
    const opener = e.target.closest('[data-cart-open]');
    if (opener) open(drawer, opener);
  });
  window.addEventListener('storage', (e) => { if (e.key === KEY) { items = load(); render(); } });
  render();
}
