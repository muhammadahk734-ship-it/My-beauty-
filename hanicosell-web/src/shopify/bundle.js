import { $, $$, toast, reducedMotion } from '../js/ui.js';

/*
 * Deromize Atelier, the make-your-own set page (sections/hc-bundle-builder.liquid).
 * State: the chosen box, the variants in it ({ v: variantId, q: quantity }, in the order added) and gift options.
 * It is kept in localStorage so a shopper can come back to it, and can be shared as a #bundle= link.
 * "Add bundle to cart" adds every item with a shared "Bundle" line property, saves gift details as cart
 * attributes, and applies the discount code of the tier the box reached via /cart/update.js.
 */
const STORE_KEY = 'deromize-bundle-v1';
const MAX_MSG = 200;

export function initBundle(cartApi) {
  const root = $('[data-bundle]');
  if (!root) return;
  let cfg;
  try { cfg = JSON.parse($('[data-bundle-config]', root).textContent); } catch { return; }

  const fmt = cartApi?.formatMoney || ((c) => `$${(c / 100).toFixed(2)}`);
  const routeRoot = (window.Shopify && window.Shopify.routes && window.Shopify.routes.root) || '/';
  const boxes = cfg.boxes.length ? cfg.boxes : [{ id: 'box', name: 'Your box', slots: 6, gift: false }];
  const tiers = cfg.tiers.filter((t) => t.pct > 0).sort((a, b) => a.qty - b.qty);
  const variants = new Map();
  cfg.products.forEach((p) => p.variants.forEach((v) => variants.set(v.id, { p, v })));

  const el = {
    grid: $('[data-bundle-grid]', root),
    cards: $$('[data-bp]', root),
    slots: $('[data-slots]', root),
    items: $('[data-bundle-items]', root),
    tpl: $('#bundle-item-template'),
    tierText: $('[data-tier-text]', root),
    tierBar: $('[data-tier-bar]', root),
    chart: $('[data-tier-chart]', root),
    mood: $('[data-sum-mood]', root),
    split: $('[data-sum-split]', root),
    rings: $$('[data-ring]', root),
    add: $('[data-bundle-add]', root),
    addLabel: $('[data-bundle-add-label]', root),
    hint: $('[data-bundle-hint]', root),
    summary: $('[data-bundle-summary]', root),
    scrim: $('[data-bundle-scrim]', root),
    giftToggle: $('[data-gift-toggle]', root),
    giftFields: $('[data-gift-fields]', root),
    search: $('[data-bundle-search]', root),
    sort: $('[data-bundle-sort]', root),
    empty: $('[data-bundle-empty]', root),
  };

  let state = { box: boxes[0].id, items: [], gift: { on: !!boxes[0].gift, to: '', from: '', msg: '' } };
  let filter = '';
  let lastTierPct = 0;

  /* ---------- derived values ---------- */
  const box = () => boxes.find((b) => b.id === state.box) || boxes[0];
  const cap = () => box().slots;
  const units = () => state.items.reduce((n, it) => n + it.q, 0);
  const qtyOf = (v) => state.items.find((it) => it.v === v)?.q || 0;
  const tierFor = (n) => tiers.filter((t) => n >= t.qty).pop() || null;
  const nextTier = (n) => tiers.find((t) => n < t.qty && t.qty <= cap()) || null;
  const totals = () => {
    const sub = state.items.reduce((s, it) => s + (variants.get(it.v)?.v.price || 0) * it.q, 0);
    const compare = state.items.reduce((s, it) => {
      const v = variants.get(it.v)?.v;
      return s + Math.max(v?.compare || 0, v?.price || 0) * it.q;
    }, 0);
    const tier = tierFor(units());
    const disc = tier ? Math.round((sub * tier.pct) / 100) : 0;
    const gift = state.gift.on ? cfg.gift.price || 0 : 0;
    return { sub, compare, tier, disc, gift, total: sub - disc + gift, saved: compare - sub + disc };
  };

  /* ---------- persistence ---------- */
  const save = () => { try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch { /* private mode */ } };
  function sanitize(s) {
    const b = boxes.find((x) => x.id === s?.box) || boxes[0];
    const items = [];
    let n = 0;
    for (const it of Array.isArray(s?.items) ? s.items : []) {
      const rec = variants.get(Number(it.v));
      const q = Math.max(0, Math.min(Number(it.q) || 0, b.slots - n));
      if (!rec || !rec.v.available || !q) continue;
      items.push({ v: rec.v.id, q });
      n += q;
    }
    const g = s?.gift || {};
    return { box: b.id, items, gift: { on: !!g.on, to: String(g.to || '').slice(0, 40), from: String(g.from || '').slice(0, 40), msg: String(g.msg || '').slice(0, MAX_MSG) } };
  }
  function load() {
    const m = location.hash.match(/^#bundle=([^:]+):([\d.,x]*)$/);
    if (m) {
      const items = m[2].split(',').filter(Boolean).map((p) => { const [v, q] = p.split('x'); return { v: Number(v), q: Number(q) || 1 }; });
      const b = boxes.find((x) => x.id === m[1]);
      state = sanitize({ box: m[1], items, gift: { on: !!b?.gift } });
      history.replaceState(null, '', location.pathname + location.search);
      return 'link';
    }
    try { const raw = localStorage.getItem(STORE_KEY); if (raw) state = sanitize(JSON.parse(raw)); } catch { /* ignore */ }
    return null;
  }

  /* ---------- actions ---------- */
  function setQty(v, q, source) {
    const before = units();
    const current = qtyOf(v);
    const room = cap() - (before - current);
    const next = Math.max(0, Math.min(q, room));
    if (q > current && next === current) { full(); return; }
    if (next === 0) state.items = state.items.filter((it) => it.v !== v);
    else if (current) state.items.find((it) => it.v === v).q = next;
    else state.items.push({ v, q: next });
    if (next > current && source) fly(source);
    if (next > current) buzz();
    save();
    render();
    const rec = variants.get(v);
    announce(next > current ? `${rec.p.title} added. ${units()} of ${cap()} in your box.` : `${rec.p.title} removed. ${units()} of ${cap()} in your box.`);
  }
  const add = (v, source) => setQty(v, qtyOf(v) + 1, source);

  function full() {
    toast(`${box().name} is complete — choose a larger set or swap a piece`);
    el.slots.classList.remove('bundle-shake');
    void el.slots.offsetWidth;
    el.slots.classList.add('bundle-shake');
  }

  function chooseBox(id) {
    if (id === state.box) return;
    const b = boxes.find((x) => x.id === id);
    if (!b) return;
    state.box = id;
    let room = b.slots;
    const kept = [];
    for (const it of state.items) { const q = Math.min(it.q, room); if (q) kept.push({ v: it.v, q }); room -= q; }
    const removed = units() - kept.reduce((n, it) => n + it.q, 0);
    state.items = kept;
    if (b.gift && !state.gift.on) state.gift.on = true;
    if (removed > 0) toast(`${b.name} holds ${b.slots} pieces — we kept your first ${b.slots}`);
    save();
    render();
  }

  function surprise() {
    const room = cap() - units();
    if (room <= 0) { full(); return; }
    const pool = [];
    cfg.products.forEach((p) => { const v = p.variants.find((x) => x.available); if (v) pool.push(v.id); });
    if (!pool.length) return;
    // Prefer products not in the box yet, then repeat favourites.
    const fresh = pool.filter((v) => !state.items.some((it) => variants.get(it.v).p === variants.get(v).p));
    const order = [...shuffle(fresh), ...shuffle(pool)];
    for (let i = 0; i < room; i++) {
      const v = order[i % order.length];
      const it = state.items.find((x) => x.v === v);
      if (it) it.q += 1; else state.items.push({ v, q: 1 });
    }
    save();
    render();
    toast('Curated by our team — swap any piece you like');
  }

  async function share() {
    const code = state.items.map((it) => `${it.v}x${it.q}`).join(',');
    const url = `${location.origin}${location.pathname}#bundle=${state.box}:${code}`;
    try {
      if (navigator.share && matchMedia('(pointer: coarse)').matches) await navigator.share({ title: document.title, url });
      else { await navigator.clipboard.writeText(url); toast('Set link copied — share it with a friend'); }
    } catch (e) {
      if (e?.name !== 'AbortError') toast('Could not copy the link');
    }
  }

  function clear() {
    if (!state.items.length) return;
    const undo = state.items.map((it) => ({ ...it }));
    state.items = [];
    save();
    render();
    toast('Set cleared — press Ctrl+Z to undo');
    lastUndo = undo;
  }
  let lastUndo = null;

  async function api(path, body) {
    const res = await fetch(`${routeRoot}${path.replace(/^\//, '')}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    if (res.status === 429) throw new Error('The store is busy — please try again in a moment');
    if (!res.ok) throw new Error(data.description || data.message || 'Could not add your set — please try again');
    return data;
  }

  async function addToCart() {
    const n = units();
    const first = tiers[0]?.qty || 1;
    if (n < Math.min(first, cap())) return;
    const t = totals();
    const id = Math.random().toString(36).slice(2, 6).toUpperCase();
    const label = `${box().name} · ${id}`;
    const props = { Bundle: label, _bundle: id };
    const items = state.items.map((it) => ({ id: it.v, quantity: it.q, properties: props }));
    if (state.gift.on && cfg.gift.variant) items.push({ id: cfg.gift.variant, quantity: 1, properties: props });

    el.add.disabled = true;
    el.addLabel.textContent = 'Adding…';
    try {
      await api('/cart/add.js', { items });
      const attributes = {};
      if (state.gift.on) {
        attributes['Gift box'] = label;
        attributes['Gift to'] = state.gift.to;
        attributes['Gift from'] = state.gift.from;
        attributes['Gift message'] = state.gift.msg;
      }
      // Keep any codes the shopper already has, swap in this bundle's tier code.
      const current = await fetch(`${routeRoot}cart.js`, { headers: { Accept: 'application/json' } }).then((r) => r.json());
      const tierCodes = tiers.map((x) => (x.code || '').toUpperCase()).filter(Boolean);
      const keep = (current.discount_codes || []).map((c) => c.code).filter((c) => !tierCodes.includes(c.toUpperCase()));
      const code = t.tier?.code || '';
      const update = { attributes };
      if (code) update.discount = [...keep, code].join(',');
      let cart = await api('/cart/update.js', update);
      let applied = false;
      if (code) {
        applied = (cart.discount_codes || []).some((c) => c.code.toUpperCase() === code.toUpperCase() && c.applicable);
        if (!applied) cart = await api('/cart/update.js', { discount: keep.join(',') });
      }
      await cartApi?.refresh?.();
      cartApi?.openDrawer?.(el.add);
      closeSheet();
      toast(applied ? `Your atelier set is in the cart — ${t.tier.pct}% off applied` : 'Your atelier set is in the cart');
      state.items = [];
      state.gift = { on: !!box().gift, to: '', from: '', msg: '' };
      save();
      render();
    } catch (e) {
      toast(e.message || 'Could not add your set — please try again');
    } finally {
      el.addLabel.textContent = 'Add my set to cart';
      render();
    }
  }

  /* ---------- rendering ---------- */
  function render() {
    const n = units();
    const c = cap();
    const b = box();
    const t = totals();

    $$('[data-box]', root).forEach((btn) => btn.setAttribute('aria-checked', String(btn.dataset.box === state.box)));
    $('[data-sum-title]', root).textContent = b.name;
    $('[data-fill-count]', root).textContent = n;
    $('[data-fill-cap]', root).textContent = c;

    // Product cards
    el.cards.forEach((card) => {
      const sel = $('[data-bp-variant]', card);
      const pid = Number(card.dataset.bp);
      const product = cfg.products.find((p) => p.id === pid);
      if (!product) return;
      const v = sel ? Number(sel.value) : product.variants[0].id;
      const rec = variants.get(v);
      const q = qtyOf(v);
      const productQty = state.items.filter((it) => variants.get(it.v)?.p.id === pid).reduce((s, it) => s + it.q, 0);
      const addBtn = $('[data-bp-add]', card);
      const stepper = $('[data-bp-stepper]', card);
      const available = !!rec?.v.available;
      addBtn.hidden = q > 0;
      stepper.hidden = q === 0;
      $('[data-bp-qty]', card).textContent = q;
      $('[data-bp-inc]', card).disabled = n >= c;
      addBtn.disabled = !available || n >= c;
      $('[data-bp-add-label]', card).textContent = !available ? 'Sold out' : n >= c ? 'Set complete' : 'Add to set';
      const badge = $('[data-bp-badge]', card);
      badge.hidden = productQty === 0;
      badge.textContent = `${productQty} in set`;
      card.classList.toggle('is-in', productQty > 0);
      if (rec) {
        $('[data-bp-price]', card).textContent = fmt(rec.v.price);
        const cmp = $('[data-bp-compare]', card);
        if (cmp) { cmp.hidden = !(rec.v.compare > rec.v.price); cmp.textContent = fmt(rec.v.compare); }
      }
    });

    // Slots
    const unitsList = [];
    state.items.forEach((it) => { for (let i = 0; i < it.q; i++) unitsList.push(it.v); });
    const prevFilled = el.slots.querySelectorAll('.is-filled').length;
    el.slots.className = `bundle-slots mt-gutter-md grid gap-gutter-xs ${c <= 3 ? 'grid-cols-3' : c === 4 ? 'grid-cols-4' : c <= 6 ? 'grid-cols-3' : 'grid-cols-4'}`;
    el.slots.replaceChildren(...Array.from({ length: c }, (_, i) => {
      const slot = document.createElement('div');
      slot.className = 'bundle-slot';
      const v = unitsList[i];
      if (v) {
        const rec = variants.get(v);
        slot.classList.add('is-filled');
        if (i < prevFilled) slot.style.animation = 'none';
        const img = new Image();
        img.src = rec.v.image || rec.p.image || '';
        img.alt = '';
        img.className = 'w-full h-full object-cover';
        img.loading = 'lazy';
        if (img.src) slot.append(img);
        const x = document.createElement('button');
        x.type = 'button';
        x.className = 'bundle-slot-x';
        x.setAttribute('aria-label', `Remove one ${rec.p.title}`);
        x.innerHTML = '<svg viewBox="0 -960 960 960" class="w-3.5 h-3.5" fill="currentColor" aria-hidden="true"><path d="m256-200-56-56 224-224-224-224 56-56 224 224 224-224 56 56-224 224 224 224-56 56-224-224-224 224Z"/></svg>';
        x.addEventListener('click', () => setQty(v, qtyOf(v) - 1));
        slot.append(x);
      } else {
        if (i === n) slot.classList.add('is-next');
        slot.textContent = i === n ? '+' : String(i + 1);
        slot.setAttribute('aria-hidden', 'true');
      }
      return slot;
    }));

    // Tier progress: an emotional line, a smart nudge, the savings staircase and the ring gauge
    const reachable = tiers.filter((x) => x.qty <= c);
    const nt = nextTier(n);
    const extra = nt ? extraSaving(nt, n, t) : 0;
    if (!reachable.length) el.tierText.textContent = `${n} of ${c} pieces`;
    else if (t.tier && !nt) el.tierText.textContent = `Best price unlocked — ${t.tier.pct}% off this set`;
    else if (nt) el.tierText.textContent = `Add ${nt.qty - n} more for ${nt.pct}% off${extra > 0 ? ` — about ${fmt(extra)} more saved` : ''}`;
    else el.tierText.textContent = `${n} of ${c} pieces`;
    const feel = mood(n, c, t);
    if (el.mood.textContent !== feel) {
      el.mood.textContent = feel;
      el.mood.classList.remove('bundle-mood');
      void el.mood.offsetWidth;
      el.mood.classList.add('bundle-mood');
    }
    const pct = Math.min(100, Math.round((n / c) * 100));
    el.tierBar.setAttribute('aria-valuenow', pct);
    el.tierBar.setAttribute('aria-valuetext', `${n} of ${c} pieces, ${t.tier?.pct || 0}% off`);
    const maxPct = Math.max(1, ...reachable.map((x) => x.pct));
    el.chart.replaceChildren(...Array.from({ length: c }, (_, i) => {
      const k = i + 1;
      const tierK = tierFor(k);
      const pk = tierK && tierK.qty <= c ? tierK.pct : 0;
      const col = document.createElement('span');
      col.className = `bundle-col${k <= n ? ' is-on' : ''}${nt && k === nt.qty ? ' is-target' : ''}${k === n ? ' is-now' : ''}`;
      col.style.setProperty('--h', `${pk ? 22 + (pk / maxPct) * 78 : 10}%`);
      col.style.setProperty('--i', i);
      const starts = reachable.some((x) => x.qty === k);
      col.innerHTML = `<span class="bundle-col-bar">${starts ? `<em>${pk}%</em>` : ''}</span><span class="bundle-col-n">${k}</span>`;
      col.title = pk ? `${k} pieces: ${pk}% off` : `${k} piece${k > 1 ? 's' : ''}: full price`;
      return col;
    }));
    const nowPct = t.tier?.pct || 0;
    el.rings.forEach((r) => {
      $('[data-ring-fill]', r).style.strokeDashoffset = String(100 - (nowPct / maxPct) * 100);
      $('[data-ring-pct]', r).textContent = `${nowPct}%`;
      r.classList.toggle('is-max', nowPct > 0 && nowPct === maxPct);
    });
    if (nowPct > lastTierPct && lastTierPct !== -1) {
      el.tierBar.classList.remove('is-celebrate');
      void el.tierBar.offsetWidth;
      el.tierBar.classList.add('is-celebrate');
      if (rendered) {
        toast(nowPct === maxPct ? `Best price unlocked — ${nowPct}% off your set` : `${nowPct}% off unlocked — beautifully done`);
        el.rings.forEach((r) => burst(r));
        buzz([12, 40, 18]);
      }
    }
    lastTierPct = nowPct;

    // Line items
    el.items.replaceChildren(...state.items.map((it) => {
      const rec = variants.get(it.v);
      const li = el.tpl.content.firstElementChild.cloneNode(true);
      const img = new Image();
      img.src = rec.v.image || rec.p.image || '';
      img.alt = '';
      img.className = 'w-full h-full object-cover';
      if (img.src) $('[data-bi-media]', li).append(img);
      $('[data-bi-name]', li).textContent = rec.p.title;
      $('[data-bi-meta]', li).textContent = [rec.v.title !== 'Default Title' ? rec.v.title : '', `${fmt(rec.v.price)} each`].filter(Boolean).join(' · ');
      $('[data-bi-qty]', li).textContent = it.q;
      $('[data-bi-price]', li).textContent = fmt(rec.v.price * it.q);
      const dec = $('[data-bi-dec]', li), inc = $('[data-bi-inc]', li);
      dec.setAttribute('aria-label', `Remove one ${rec.p.title}`);
      inc.setAttribute('aria-label', `Add one more ${rec.p.title}`);
      inc.disabled = n >= c;
      dec.addEventListener('click', () => setQty(it.v, it.q - 1));
      inc.addEventListener('click', () => setQty(it.v, it.q + 1));
      if (rendered) li.classList.remove('animate-rise');
      return li;
    }));

    // Totals
    $('[data-sum-sub]', root).textContent = n ? fmt(t.sub) : '—';
    $('[data-sum-disc-row]', root).hidden = !t.disc;
    $('[data-sum-pct]', root).textContent = t.tier ? `(${t.tier.pct}%)` : '';
    $('[data-sum-disc]', root).textContent = `−${fmt(t.disc)}`;
    $('[data-sum-gift-row]', root).hidden = !state.gift.on;
    $('[data-sum-gift]', root).textContent = cfg.gift.price ? fmt(cfg.gift.price) : 'Free';
    countTo($('[data-sum-total]', root), n ? t.total : null);
    const was = $('[data-sum-was]', root);
    was.hidden = !(n && t.saved > 0);
    was.textContent = fmt(t.compare + t.gift);
    const saveEl = $('[data-sum-save]', root);
    saveEl.hidden = !(n && t.saved > 0);
    saveEl.textContent = `You save ${fmt(t.saved)} with your atelier set`;
    const paid = Math.max(0, t.compare + t.gift - t.saved);
    el.split.hidden = !(n && t.saved > 0);
    if (n && t.saved > 0) {
      const sp = Math.max(6, Math.round((t.saved / (paid + t.saved)) * 100));
      $('[data-split-pay]', el.split).style.width = `${100 - sp}%`;
      $('[data-split-save]', el.split).style.width = `${sp}%`;
      $('[data-split-save]', el.split).textContent = `${sp}%`;
    }
    el.add.classList.toggle('is-shine', !!t.tier && !nt);

    // CTA
    const minQty = Math.min(tiers[0]?.qty || 1, c);
    el.add.disabled = n < minQty;
    el.hint.textContent = n === 0 ? `Choose at least ${minQty} piece${minQty > 1 ? 's' : ''} to begin your ${b.name}`
      : n < minQty ? `Add ${minQty - n} more to check out this set`
      : n < c ? `${c - n} place${c - n > 1 ? 's' : ''} left — keep curating or check out now` : 'Your set is complete';

    // Gift
    el.giftToggle.checked = state.gift.on;
    el.giftFields.classList.toggle('is-open', state.gift.on);
    el.giftFields.setAttribute('aria-hidden', String(!state.gift.on));
    $$('input, textarea', el.giftFields).forEach((f) => { f.tabIndex = state.gift.on ? 0 : -1; });
    $$('[data-gift]', root).forEach((f) => { if (document.activeElement !== f) f.value = state.gift[f.dataset.gift] || ''; });
    $('[data-gift-count]', root).textContent = state.gift.msg.length;

    // Steps
    const step = n === 0 ? 2 : n < c ? 2 : 3;
    $$('[data-step-link]', root).forEach((a) => {
      const s = Number(a.dataset.stepLink);
      a.toggleAttribute('aria-current', false);
      if (s === step) a.setAttribute('aria-current', 'step');
      a.classList.toggle('is-done', s < step);
    });

    // Phone bar
    $('[data-bar-count]', root).textContent = `${n}/${c}`;
    $('[data-bar-pct]', root).textContent = t.tier ? `· ${t.tier.pct}% off` : '';
    const barTotal = $('[data-bar-total]', root);
    if (n) countTo(barTotal, t.total); else { barTotal.dataset.v = ''; barTotal.textContent = 'Begin your set'; }
    $('[data-bar-slots]', root).replaceChildren(...unitsList.slice(0, 4).map((v) => {
      const rec = variants.get(v);
      const s = document.createElement('span');
      s.className = 'w-9 h-9 rounded-full border-2 border-white bg-surface-tint overflow-hidden shadow-soft';
      const img = new Image(); img.src = rec.v.image || rec.p.image || ''; img.alt = ''; img.className = 'w-full h-full object-cover';
      if (img.src) s.append(img);
      return s;
    }));
    rendered = true;
  }
  let rendered = false;

  /* ---------- search, filter, sort ---------- */
  function applyFilters() {
    const q = (el.search.value || '').trim().toLowerCase();
    let shown = 0;
    el.cards.forEach((card) => {
      const ok = (!filter || card.dataset.type === filter) && (!q || card.dataset.name.includes(q));
      card.classList.toggle('is-hidden', !ok);
      if (ok) shown++;
    });
    el.empty.hidden = shown > 0;
    const mode = el.sort.value;
    const sorted = [...el.cards].sort((a, b) => {
      if (mode === 'price-asc') return a.dataset.price - b.dataset.price;
      if (mode === 'price-desc') return b.dataset.price - a.dataset.price;
      if (mode === 'name') return a.dataset.name.localeCompare(b.dataset.name);
      return a.dataset.order - b.dataset.order;
    });
    el.grid.append(...sorted);
  }

  /* ---------- fly-to-box animation ---------- */
  function fly(card) {
    if (reducedMotion()) return;
    const img = $('img', card);
    const target = window.innerWidth >= 1024 ? el.slots : $('[data-bar-slots]', root) || $('[data-summary-open]', root);
    if (!img || !target || !img.animate) return;
    const a = img.getBoundingClientRect();
    const b = target.getBoundingClientRect();
    if (!b.width) return;
    const ghost = img.cloneNode();
    Object.assign(ghost.style, { position: 'fixed', left: `${a.left}px`, top: `${a.top}px`, width: `${a.width}px`, height: `${a.height}px`, borderRadius: '16px', zIndex: 60, pointerEvents: 'none', objectFit: 'cover' });
    ghost.removeAttribute('srcset');
    ghost.src = img.currentSrc || img.src;
    document.body.append(ghost);
    const dx = b.left + b.width / 2 - (a.left + a.width / 2);
    const dy = b.top + Math.min(b.height, 80) / 2 - (a.top + a.height / 2);
    ghost.animate([
      { transform: 'translate(0,0) scale(1)', opacity: 1 },
      { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - 60}px) scale(.5)`, opacity: 0.9, offset: 0.6 },
      { transform: `translate(${dx}px, ${dy}px) scale(.15)`, opacity: 0.2 },
    ], { duration: 650, easing: 'cubic-bezier(.2,.7,0,1)' }).onfinish = () => ghost.remove();
  }

  /* ---------- phone sheet ---------- */
  const opener = $('[data-summary-open]', root);
  function openSheet() {
    el.summary.classList.add('is-open');
    el.scrim.classList.remove('pointer-events-none');
    el.scrim.classList.add('opacity-100');
    opener?.setAttribute('aria-expanded', 'true');
    document.documentElement.style.overflow = 'hidden';
    $('[data-summary-close]', root)?.focus();
  }
  function closeSheet() {
    if (!el.summary.classList.contains('is-open')) return;
    el.summary.classList.remove('is-open');
    el.scrim.classList.add('pointer-events-none');
    el.scrim.classList.remove('opacity-100');
    opener?.setAttribute('aria-expanded', 'false');
    document.documentElement.style.overflow = '';
    opener?.focus();
  }

  /* ---------- live region ---------- */
  const live = document.createElement('p');
  live.className = 'sr-only';
  live.setAttribute('aria-live', 'polite');
  root.append(live);
  const announce = (msg) => { live.textContent = msg; };

  /* ---------- events ---------- */
  root.addEventListener('click', (e) => {
    const t = e.target;
    const boxBtn = t.closest('[data-box]');
    if (boxBtn) { chooseBox(boxBtn.dataset.box); return; }
    const card = t.closest('[data-bp]');
    if (card) {
      const sel = $('[data-bp-variant]', card);
      const product = cfg.products.find((p) => p.id === Number(card.dataset.bp));
      const v = sel ? Number(sel.value) : product?.variants[0].id;
      if (t.closest('[data-bp-add]') || t.closest('[data-bp-inc]')) { add(v, card); return; }
      if (t.closest('[data-bp-dec]')) { setQty(v, qtyOf(v) - 1); return; }
    }
    const chip = t.closest('[data-bundle-filter]');
    if (chip) {
      filter = chip.dataset.bundleFilter;
      $$('[data-bundle-filter]', root).forEach((c) => c.setAttribute('aria-pressed', String(c === chip)));
      applyFilters();
      return;
    }
    if (t.closest('[data-bundle-reset]')) {
      el.search.value = '';
      filter = '';
      $$('[data-bundle-filter]', root).forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.bundleFilter === '')));
      applyFilters();
      return;
    }
    if (t.closest('[data-bundle-surprise]')) { surprise(); return; }
    if (t.closest('[data-bundle-share]')) { share(); return; }
    if (t.closest('[data-bundle-clear]')) { clear(); return; }
    if (t.closest('[data-bundle-add]')) { addToCart(); return; }
    if (t.closest('[data-summary-open]')) { openSheet(); return; }
    if (t.closest('[data-summary-close]') || t === el.scrim) closeSheet();
  });
  el.scrim.addEventListener('click', closeSheet);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeSheet();
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z' && lastUndo && !/input|textarea/i.test(document.activeElement?.tagName || '')) {
      state.items = lastUndo; lastUndo = null; save(); render(); toast('Set restored');
    }
  });
  root.addEventListener('change', (e) => {
    if (e.target.matches('[data-bp-variant]')) render();
    if (e.target === el.giftToggle) { state.gift.on = el.giftToggle.checked; save(); render(); }
    if (e.target === el.sort) applyFilters();
  });
  root.addEventListener('input', (e) => {
    if (e.target === el.search) applyFilters();
    const g = e.target.dataset?.gift;
    if (g) {
      state.gift[g] = e.target.value.slice(0, g === 'msg' ? MAX_MSG : 40);
      $('[data-gift-count]', root).textContent = state.gift.msg.length;
      save();
    }
  });
  // Keyboard arrows move between box options (radio group).
  root.addEventListener('keydown', (e) => {
    const btn = e.target.closest?.('[data-box]');
    if (!btn || !['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp'].includes(e.key)) return;
    e.preventDefault();
    const all = $$('[data-box]', root);
    const i = all.indexOf(btn) + (e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1);
    const next = all[(i + all.length) % all.length];
    next.focus();
    chooseBox(next.dataset.box);
  });
  $$('[data-step-link]', root).forEach((a) => a.addEventListener('click', (e) => {
    const target = document.getElementById(a.getAttribute('href').slice(1));
    if (!target) return;
    e.preventDefault();
    target.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' });
  }));

  /* ---------- feelings, numbers and small delights ---------- */
  function mood(n, c, t) {
    if (!n) return 'An empty set, full of possibility';
    if (n >= c) return 'Complete. Your skin is going to love this.';
    if (!t.tier) return n === 1 ? 'A beautiful first choice — one more and the savings begin' : 'A lovely start';
    const best = tiers.filter((x) => x.qty <= c).pop();
    if (best && t.tier.pct === best.pct) return 'Best price unlocked. Now it is all about you.';
    return n / c >= 0.5 ? 'Taking shape beautifully — keep going' : 'Savings unlocked — this is getting good';
  }
  // How much more the shopper saves by reaching the next tier with the lowest-priced available piece.
  function extraSaving(nt, n, t) {
    const cheapest = Math.min(...cfg.products.flatMap((p) => p.variants.filter((v) => v.available).map((v) => v.price)));
    if (!Number.isFinite(cheapest)) return 0;
    const sub = t.sub + cheapest * (nt.qty - n);
    return Math.round((sub * nt.pct) / 100) - t.disc;
  }
  // Rolls a money figure from its last value to the new one.
  function countTo(node, cents) {
    if (cents == null) { node.dataset.v = ''; node.textContent = '—'; return; }
    const from = node.dataset.v === '' || node.dataset.v == null ? NaN : Number(node.dataset.v);
    node.dataset.v = cents;
    cancelAnimationFrame(node._raf);
    if (!rendered || reducedMotion() || Number.isNaN(from) || from === cents) { node.textContent = fmt(cents); return; }
    const start = performance.now();
    const step = (now) => {
      const k = Math.min(1, (now - start) / 450);
      node.textContent = fmt(Math.round(from + (cents - from) * (1 - Math.pow(1 - k, 3))));
      if (k < 1) node._raf = requestAnimationFrame(step);
    };
    node._raf = requestAnimationFrame(step);
  }
  // A short sparkle burst around an element when a new tier unlocks.
  function burst(anchor) {
    if (reducedMotion() || !anchor.animate) return;
    const r = anchor.getBoundingClientRect();
    if (!r.width) return;
    const colors = ['#6B5BD6', '#A78BFA', '#C4B5FD', '#EDE9FE'];
    for (let i = 0; i < 14; i++) {
      const dot = document.createElement('span');
      const size = 4 + Math.random() * 5;
      Object.assign(dot.style, { position: 'fixed', left: `${r.left + r.width / 2}px`, top: `${r.top + r.height / 2}px`, width: `${size}px`, height: `${size}px`, borderRadius: i % 3 ? '50%' : '2px', background: colors[i % colors.length], zIndex: 70, pointerEvents: 'none' });
      document.body.append(dot);
      const ang = (Math.PI * 2 * i) / 14 + Math.random() * 0.4;
      const dist = 34 + Math.random() * 30;
      dot.animate([
        { transform: 'translate(-50%,-50%) scale(1)', opacity: 1 },
        { transform: `translate(calc(-50% + ${Math.cos(ang) * dist}px), calc(-50% + ${Math.sin(ang) * dist}px)) scale(.3) rotate(${Math.random() * 180}deg)`, opacity: 0 },
      ], { duration: 700 + Math.random() * 300, easing: 'cubic-bezier(.15,.8,.3,1)' }).onfinish = () => dot.remove();
    }
  }
  // A tiny haptic tap on phones that support it.
  const buzz = (pattern = 10) => { try { if (!reducedMotion() && matchMedia('(pointer: coarse)').matches) navigator.vibrate?.(pattern); } catch { /* unsupported */ } };

  function shuffle(a) { const r = [...a]; for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; }

  const from = load();
  lastTierPct = -1;
  render();
  lastTierPct = totals().tier?.pct || 0;
  applyFilters();
  if (from === 'link') toast('A shared atelier set is loaded — make it yours');
  else if (units() > 0) toast('Welcome back — your atelier set was saved');
}
