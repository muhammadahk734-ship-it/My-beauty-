/* CosmiBoo theme scripts */
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const formatMoney = (cents) => {
    const fmt = (window.theme && theme.moneyFormat) || '${{amount}}';
    const n = (cents / 100);
    const withDelims = (num, dec) => num.toFixed(dec).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return fmt.replace(/\{\{\s*(\w+)\s*\}\}/, (_, k) => {
      if (k === 'amount_no_decimals') return withDelims(n, 0);
      if (k === 'amount_with_comma_separator') return n.toFixed(2).replace('.', ',');
      if (k === 'amount_no_decimals_with_comma_separator') return withDelims(n, 0).replace(/,/g, '.');
      return withDelims(n, 2);
    });
  };

  let toastTimer;
  const toast = (msg) => {
    let el = $('.toast');
    if (!el) { el = document.createElement('div'); el.className = 'toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
    el.textContent = msg;
    el.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('is-visible'), 2400);
  };

  /* ---------- Focus trap helpers ---------- */
  let lastFocus = null;
  const focusables = (el) => $$('a[href],button:not([disabled]),input:not([type=hidden]),select,textarea,[tabindex]:not([tabindex="-1"])', el).filter((n) => n.offsetParent !== null);
  const openLayer = (el) => {
    if (!el) return;
    lastFocus = document.activeElement;
    el.classList.add('is-open');
    el.setAttribute('aria-hidden', 'false');
    document.documentElement.style.overflow = 'hidden';
    const f = focusables(el);
    (el.querySelector('[data-search-input]') || f[0])?.focus();
  };
  const closeLayer = (el) => {
    if (!el) return;
    el.classList.remove('is-open');
    el.setAttribute('aria-hidden', 'true');
    if (!$('.drawer.is-open, .modal.is-open')) document.documentElement.style.overflow = '';
    lastFocus?.focus?.();
  };
  document.addEventListener('keydown', (e) => {
    const open = $$('.drawer.is-open, .modal.is-open').pop();
    if (!open) return;
    if (e.key === 'Escape') closeLayer(open);
    if (e.key === 'Tab') {
      const f = focusables(open);
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    }
  });
  document.addEventListener('click', (e) => {
    const opener = e.target.closest('[data-drawer-open]');
    if (opener) { e.preventDefault(); openLayer(document.getElementById(opener.dataset.drawerOpen)); opener.setAttribute('aria-expanded', 'true'); return; }
    const closer = e.target.closest('[data-drawer-close], [data-modal-close]');
    if (closer) { closeLayer(closer.closest('.drawer, .modal')); $$('[data-drawer-open]').forEach((b) => b.setAttribute('aria-expanded', 'false')); }
  });

  /* ---------- Header: overlay offset + solid on scroll ---------- */
  const header = $('[data-header]');
  const announce = $('#AnnouncementBar');
  const setOffsets = () => {
    const ah = announce ? announce.offsetHeight : 0;
    document.documentElement.style.setProperty('--announce-h', ah + 'px');
    if (header) document.documentElement.style.setProperty('--header-offset', header.offsetHeight + 'px');
  };
  const onScroll = () => { if (header) header.classList.toggle('is-solid', window.scrollY > 10); };
  setOffsets();
  onScroll();
  window.addEventListener('resize', setOffsets);
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------- Hero slider ---------- */
  $$('[data-hero]').forEach((hero) => {
    const slides = $$('.hero__slide', hero);
    if (slides.length < 2) return;
    let i = 0, timer;
    const cur = $('[data-hero-current]', hero);
    const bar = $('[data-hero-progress]', hero);
    const go = (n) => {
      slides[i].classList.remove('is-active'); slides[i].setAttribute('aria-hidden', 'true');
      i = (n + slides.length) % slides.length;
      slides[i].classList.add('is-active'); slides[i].removeAttribute('aria-hidden');
      if (cur) cur.textContent = String(i + 1).padStart(2, '0');
      if (bar) bar.style.width = ((i + 1) / slides.length * 100) + '%';
    };
    const auto = hero.dataset.autoplay === 'true' && !reduceMotion;
    const start = () => { if (auto) { clearInterval(timer); timer = setInterval(() => go(i + 1), +hero.dataset.speed || 6000); } };
    $('[data-hero-next]', hero)?.addEventListener('click', () => { go(i + 1); start(); });
    $('[data-hero-prev]', hero)?.addEventListener('click', () => { go(i - 1); start(); });
    hero.addEventListener('mouseenter', () => clearInterval(timer));
    hero.addEventListener('mouseleave', start);
    hero.addEventListener('focusin', () => clearInterval(timer));
    let x0 = null;
    hero.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
    hero.addEventListener('touchend', (e) => {
      if (x0 === null) return;
      const dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 40) { go(dx < 0 ? i + 1 : i - 1); start(); }
      x0 = null;
    });
    start();
  });

  /* ---------- Generic scroll sliders ---------- */
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-slider-prev],[data-slider-next]');
    if (!btn) return;
    const track = document.getElementById(btn.dataset.sliderPrev || btn.dataset.sliderNext);
    if (!track) return;
    const item = track.firstElementChild;
    const step = item ? item.getBoundingClientRect().width + 24 : track.clientWidth;
    track.scrollBy({ left: btn.dataset.sliderNext ? step : -step, behavior: reduceMotion ? 'auto' : 'smooth' });
  });

  /* ---------- Product filters ---------- */
  $$('[data-filter-section]').forEach((sec) => {
    const grid = $('[data-filter-grid]', sec);
    const empty = $('[data-filter-empty]', sec);
    const pills = $$('[data-filter]', sec);
    const skinSel = $('[data-filter-skin]', sec);
    const priceSel = $('[data-filter-price]', sec);
    const cards = $$('[data-product-card]', grid);
    if (!cards.length) return;
    const original = cards.slice();
    let active = '';
    const apply = () => {
      const skin = skinSel ? skinSel.value : '';
      const pv = priceSel ? priceSel.value : '';
      let min = 0, max = Infinity, sort = '';
      if (pv.startsWith('sort-')) sort = pv.slice(5);
      else if (pv) { [min, max] = pv.split('-').map(Number); }
      let shown = 0;
      cards.forEach((c) => {
        const price = +c.dataset.price;
        const ok = (!active || c.dataset.tokens.includes(' ' + active + ' ')) &&
          (!skin || c.dataset.skin.includes(' ' + skin + ' ') || c.dataset.skin.includes(' all ')) &&
          price >= min && price < max;
        c.hidden = !ok;
        if (ok) shown++;
      });
      const order = sort ? cards.slice().sort((a, b) => sort === 'asc' ? a.dataset.price - b.dataset.price : b.dataset.price - a.dataset.price) : original;
      order.forEach((c) => grid.insertBefore(c, empty));
      if (empty) empty.hidden = shown > 0;
    };
    pills.forEach((p) => p.addEventListener('click', () => {
      pills.forEach((x) => { x.classList.remove('is-active'); x.setAttribute('aria-pressed', 'false'); });
      p.classList.add('is-active'); p.setAttribute('aria-pressed', 'true');
      active = p.dataset.filter;
      apply();
    }));
    skinSel?.addEventListener('change', apply);
    priceSel?.addEventListener('change', apply);
  });

  /* ---------- Cart ---------- */
  const cartDrawer = () => $('#CartDrawer');
  const renderCart = async (sectionsHtml) => {
    let html = sectionsHtml && sectionsHtml['cart-drawer'];
    if (!html) {
      const r = await fetch(`${theme.routes.root}?sections=cart-drawer`);
      html = (await r.json())['cart-drawer'];
    }
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const fresh = doc.querySelector('#CartDrawer');
    const old = cartDrawer();
    if (fresh && old) {
      const wasOpen = old.classList.contains('is-open');
      old.innerHTML = fresh.innerHTML;
      if (wasOpen) { old.classList.add('is-open'); old.setAttribute('aria-hidden', 'false'); }
    }
    const cart = await (await fetch(`${theme.routes.cart}.js`)).json();
    $$('[data-cart-count]').forEach((b) => { b.textContent = cart.item_count; b.dataset.count = cart.item_count; });
  };
  const addToCart = async (id, qty = 1, btn) => {
    btn?.classList.add('is-loading');
    try {
      const res = await fetch(`${theme.routes.cart_add}.js`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ items: [{ id: +id, quantity: qty }], sections: 'cart-drawer' })
      });
      const data = await res.json();
      if (!res.ok) { toast(data.description || data.message || 'Could not add to cart'); return; }
      await renderCart(data.sections);
      $$('.modal.is-open').forEach(closeLayer);
      openLayer(cartDrawer());
    } catch (err) { toast('Something went wrong. Please try again.'); }
    finally { btn?.classList.remove('is-loading'); }
  };
  const changeQty = async (key, qty) => {
    cartDrawer()?.querySelector('.drawer__panel')?.classList.add('is-loading');
    const res = await fetch(`${theme.routes.cart_change}.js`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ id: key, quantity: Math.max(0, qty), sections: 'cart-drawer' })
    });
    const data = await res.json();
    if (!res.ok) toast(data.description || data.message || 'Could not update cart');
    await renderCart(res.ok ? data.sections : null);
  };
  document.addEventListener('click', (e) => {
    const add = e.target.closest('[data-add-to-cart]');
    if (add) { e.preventDefault(); const q = add.closest('form')?.querySelector('[name=quantity]'); addToCart(add.dataset.addToCart, q ? +q.value || 1 : 1, add); return; }
    const q = e.target.closest('[data-cart-qty]');
    if (q) { changeQty(q.dataset.cartQty, +q.dataset.qty); return; }
    const open = e.target.closest('[data-cart-open]');
    if (open && cartDrawer() && !document.body.classList.contains('template-cart')) { e.preventDefault(); openLayer(cartDrawer()); }
  });
  document.addEventListener('change', (e) => {
    const inp = e.target.closest('[data-cart-input]');
    if (inp) changeQty(inp.dataset.cartInput, +inp.value);
  });

  /* ---------- Wishlist (saved in this browser) ---------- */
  const WKEY = 'cosmiboo:wishlist';
  const getWish = () => { try { return JSON.parse(localStorage.getItem(WKEY)) || []; } catch (_) { return []; } };
  const setWish = (list) => { try { localStorage.setItem(WKEY, JSON.stringify(list)); } catch (_) {} };
  const syncWish = () => {
    const list = getWish();
    $$('[data-wishlist-toggle]').forEach((b) => b.setAttribute('aria-pressed', list.includes(b.dataset.wishlistToggle) ? 'true' : 'false'));
    $$('[data-wishlist-count]').forEach((b) => { b.textContent = list.length || ''; b.dataset.count = list.length; });
  };
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-wishlist-toggle]');
    if (!b) return;
    e.preventDefault();
    const h = b.dataset.wishlistToggle;
    let list = getWish();
    const has = list.includes(h);
    list = has ? list.filter((x) => x !== h) : [...list, h];
    setWish(list); syncWish();
    toast(has ? 'Removed from wishlist' : 'Added to wishlist ♡');
    document.dispatchEvent(new CustomEvent('wishlist:change'));
  });
  syncWish();
  window.CosmiWishlist = { get: getWish };

  /* ---------- Quick view ---------- */
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const imgUrl = (src, w) => src ? src.replace(/(\.[a-z]+)(\?.*)?$/i, `$1${src.includes('?') ? '&' : '?'}width=${w}`) : '';
  document.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-quick-view]');
    if (!b) return;
    e.preventDefault();
    const modal = $('#QuickView');
    const body = $('[data-quick-view-body]', modal);
    body.innerHTML = '<p class="muted" style="padding:40px">Loading…</p>';
    openLayer(modal);
    try {
      const p = await (await fetch(`${theme.routes.root}products/${b.dataset.quickView}.js`)).json();
      const v0 = p.variants.find((v) => v.available) || p.variants[0];
      const opts = p.variants.length > 1
        ? `<label class="visually-hidden" for="QvVariant">Option</label><select id="QvVariant" data-qv-variant>${p.variants.map((v) => `<option value="${v.id}" data-price="${v.price}" data-compare="${v.compare_at_price || 0}" ${v.available ? '' : 'disabled'} ${v.id === v0.id ? 'selected' : ''}>${esc(v.title)}${v.available ? '' : ' — Sold out'}</option>`).join('')}</select>`
        : '';
      const priceHtml = (v) => `<span>${formatMoney(v.price)}</span>${v.compare_at_price > v.price ? `<s>${formatMoney(v.compare_at_price)}</s>` : ''}`;
      const desc = (p.description || '').replace(/<[^>]+>/g, ' ').trim().slice(0, 320);
      body.innerHTML = `
        <div class="qv__media">${p.featured_image ? `<img src="${imgUrl(p.featured_image, 800)}" alt="${esc(p.title)}">` : ''}</div>
        <div class="qv__info">
          <h2>${esc(p.title)}</h2>
          <div class="price" data-qv-price>${priceHtml(v0)}</div>
          ${desc ? `<p class="qv__desc">${esc(desc)}${p.description.length > 320 ? '…' : ''}</p>` : ''}
          ${opts}
          <button type="button" class="btn btn--primary" data-add-to-cart="${v0.id}" ${p.available ? '' : 'disabled'}>${p.available ? 'Add to Cart' : 'Sold out'}</button>
          <a href="${esc(p.url)}" class="btn btn--outline">View full details</a>
        </div>`;
      const sel = $('[data-qv-variant]', body);
      sel?.addEventListener('change', () => {
        const v = p.variants.find((x) => x.id === +sel.value);
        $('[data-qv-price]', body).innerHTML = priceHtml(v);
        const atc = $('[data-add-to-cart]', body);
        atc.dataset.addToCart = v.id;
        atc.disabled = !v.available;
        atc.textContent = v.available ? 'Add to Cart' : 'Sold out';
        if (v.featured_image) $('.qv__media img', body).src = imgUrl(v.featured_image.src, 800);
      });
    } catch (_) { body.innerHTML = '<p style="padding:40px">Could not load this product.</p>'; }
  });

  /* ---------- Predictive search ---------- */
  document.addEventListener('click', (e) => { if (e.target.closest('[data-search-open]')) { e.preventDefault(); openLayer($('#SearchModal')); } });
  const sInput = $('[data-search-input]');
  const sResults = $('[data-search-results]');
  let sTimer, sCtrl;
  sInput?.addEventListener('input', () => {
    clearTimeout(sTimer);
    const q = sInput.value.trim();
    if (q.length < 2) { sResults.innerHTML = ''; return; }
    sTimer = setTimeout(async () => {
      sCtrl?.abort(); sCtrl = new AbortController();
      try {
        const url = `${theme.routes.search}.json?q=${encodeURIComponent(q)}&resources[type]=product,collection&resources[limit]=6`;
        const data = await (await fetch(url, { signal: sCtrl.signal })).json();
        const { products = [], collections = [] } = data.resources.results;
        let html = '';
        if (products.length) html += '<h3>Products</h3>' + products.map((p) => `<a href="${esc(p.url)}">${p.image ? `<img src="${imgUrl(p.image, 120)}" alt="" loading="lazy">` : '<img alt="">'}<span><strong>${esc(p.title)}</strong><br><span class="muted">${formatMoney(Math.round(parseFloat(p.price) * 100))}</span></span></a>`).join('');
        if (collections.length) html += '<h3>Collections</h3>' + collections.map((c) => `<a href="${esc(c.url)}"><span>${esc(c.title)}</span></a>`).join('');
        html += products.length || collections.length
          ? `<a class="search-results__all" href="/search?q=${encodeURIComponent(q)}&type=product">View all results →</a>`
          : `<p class="muted" style="padding:12px">No results for “${esc(q)}”.</p>`;
        sResults.innerHTML = html;
      } catch (_) {}
    }, 220);
  });

  /* ---------- Reveal on scroll ---------- */
  if ('IntersectionObserver' in window && !reduceMotion) {
    const io = new IntersectionObserver((entries) => entries.forEach((en) => {
      if (en.isIntersecting) { en.target.classList.add('is-visible'); io.unobserve(en.target); }
    }), { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    $$('.reveal').forEach((el) => io.observe(el));
  } else {
    $$('.reveal').forEach((el) => el.classList.add('is-visible'));
  }
  document.addEventListener('shopify:section:load', () => $$('.reveal').forEach((el) => el.classList.add('is-visible')));
})();
