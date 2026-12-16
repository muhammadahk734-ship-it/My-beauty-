import { $, $$, reducedMotion } from '../js/ui.js';
import { observeReveal } from './effects.js';

/* Product page: gallery, variant picker, quantity, sticky phone bar, recommendations. */
export function initProduct({ formatMoney, addToCart }) {
  const section = $('[data-product-section]');
  if (section) {
    const gallery = initGallery(section);
    initVariants(section, formatMoney, gallery);
    initQuantity(section);
    initForm(section, addToCart);
    initStickyBar(section);
  }
  loadRecommendations();
}

function initGallery(section) {
  const track = $('[data-gallery-track]', section);
  if (!track) return { show() {} };
  const slides = $$('[data-media-id]', track);
  const thumbs = $$('[data-thumb]', section);
  const count = $('[data-gallery-count]', section);
  const behavior = () => (reducedMotion() ? 'auto' : 'smooth');
  const index = () => Math.round(track.scrollLeft / track.clientWidth);

  const mark = (i) => {
    if (count) count.textContent = `${i + 1} / ${slides.length}`;
    thumbs.forEach((t, n) => t.setAttribute('aria-current', String(n === i)));
    const active = thumbs[i];
    const list = active?.closest('[data-thumb-list]');
    if (!list) return;
    // The rail is vertical on desktop and a sideways row on phones: keep the active thumb in view either way.
    const vertical = list.scrollHeight > list.clientHeight + 1;
    list.scrollTo({ [vertical ? 'top' : 'left']: (vertical ? active.offsetTop : active.offsetLeft) - 8, behavior: behavior() });
  };
  const go = (i) => {
    const n = Math.max(0, Math.min(slides.length - 1, i));
    track.scrollTo({ left: n * track.clientWidth, behavior: behavior() });
    mark(n);
  };
  let t;
  track.addEventListener('scroll', () => { clearTimeout(t); t = setTimeout(() => mark(index()), 80); }, { passive: true });
  thumbs.forEach((btn, i) => btn.addEventListener('click', () => go(i)));
  $('[data-gallery-prev]', section)?.addEventListener('click', () => go(index() - 1));
  $('[data-gallery-next]', section)?.addEventListener('click', () => go(index() + 1));
  track.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); go(index() + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(index() - 1); }
  });
  return {
    show(mediaId) {
      const i = slides.findIndex((s) => s.dataset.mediaId === String(mediaId));
      if (i >= 0) go(i);
    },
  };
}

function initVariants(section, formatMoney, gallery) {
  let data;
  try { data = JSON.parse($('[data-product-json]').textContent); } catch { return; }
  const radios = $$('input[data-option-index]', section);
  if (!radios.length) return;
  const idInput = $('[data-variant-id]', section);
  const atc = $('[data-atc]', section);
  const atcLabel = $('[data-atc-label]', section);
  const stickyBtn = $('[data-sticky-atc-btn]');
  const stickyPrice = $('[data-sticky-price]');

  const selected = () => {
    const opts = [];
    radios.forEach((r) => { if (r.checked) opts[Number(r.dataset.optionIndex)] = r.value; });
    return opts;
  };

  const update = () => {
    const opts = selected();
    opts.forEach((v, i) => { const l = $(`[data-option-label="${i}"]`, section); if (l) l.textContent = v; });
    const variant = data.variants.find((v) => v.options.every((o, i) => o === opts[i]));
    if (!variant) {
      atc.disabled = true; atcLabel.textContent = 'Unavailable';
      if (stickyBtn) { stickyBtn.disabled = true; stickyBtn.textContent = 'Unavailable'; }
      return;
    }
    idInput.value = variant.id;
    section.dispatchEvent(new CustomEvent('hc:variant', { detail: variant, bubbles: true }));
    atc.disabled = !variant.available;
    const delivery = $('[data-delivery]', section);
    if (delivery) delivery.hidden = !variant.available;
    atcLabel.textContent = variant.available ? 'Add to Cart' : (variant.unavailable || 'Sold out');
    if (stickyBtn) { stickyBtn.disabled = !variant.available; stickyBtn.textContent = atcLabel.textContent; }
    $('[data-price]', section).textContent = formatMoney(variant.price);
    if (stickyPrice) stickyPrice.textContent = formatMoney(variant.price);
    const onSale = variant.compare > variant.price;
    $('[data-compare]', section).hidden = !onSale;
    $('[data-save]', section).hidden = !onSale;
    const pill = $('[data-sale-pill]', section);
    if (onSale) {
      const pct = Math.floor(((variant.compare - variant.price) * 100) / variant.compare);
      $('[data-compare-value]', section).textContent = formatMoney(variant.compare);
      $('[data-save-value]', section).textContent = pct;
      if (pill) { pill.hidden = false; pill.textContent = `${pct}% off`; }
    } else if (pill) pill.hidden = true;
    if (variant.media) gallery.show(variant.media);
    const url = new URL(location.href);
    url.searchParams.set('variant', variant.id);
    history.replaceState(null, '', url);
  };
  radios.forEach((r) => r.addEventListener('change', update));
}

function initQuantity(section) {
  const input = $('[data-qty]', section);
  if (!input) return;
  const clamp = (n) => Math.max(1, Math.min(99, Number.isFinite(n) ? n : 1));
  $('[data-qty-dec]', section)?.addEventListener('click', () => { input.value = clamp(Number(input.value) - 1); });
  $('[data-qty-inc]', section)?.addEventListener('click', () => { input.value = clamp(Number(input.value) + 1); });
  input.addEventListener('change', () => { input.value = clamp(parseInt(input.value, 10)); });
}

function initForm(section, addToCart) {
  const form = $('#hc-product-form', section);
  if (!form) return;
  const atc = $('[data-atc]', form);
  const label = $('[data-atc-label]', form);
  const err = $('[data-form-error]', form);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (atc.disabled) return;
    err.hidden = true;
    const prev = label.textContent;
    atc.disabled = true;
    label.textContent = 'Adding…';
    try {
      const qty = Number(form.querySelector('[data-qty]').value) || 1;
      await addToCart(Number(form.querySelector('[data-variant-id]').value), qty, atc.dataset.name, atc);
      form.dispatchEvent(new CustomEvent('hc:added', { bubbles: true, detail: { qty } }));
      label.textContent = 'Added ✓';
      await new Promise((r) => setTimeout(r, 1400));
    } catch (ex) {
      err.textContent = ex.message || 'Could not add to cart. Please try again.';
      err.hidden = false;
    } finally {
      atc.disabled = false;
      label.textContent = prev;
    }
  });
}

function initStickyBar(section) {
  const bar = $('[data-sticky-atc]');
  const atc = $('[data-atc]', section);
  if (!bar || !atc || !('IntersectionObserver' in window)) return;
  const btn = $('[data-sticky-atc-btn]', bar);
  btn.addEventListener('click', () => $('#hc-product-form').requestSubmit(atc));
  const footer = $('footer');
  let atcVisible = true, footerVisible = false;
  const sync = () => {
    const show = !atcVisible && !footerVisible;
    bar.classList.toggle('is-visible', show);
    bar.setAttribute('aria-hidden', String(!show));
    btn.tabIndex = show ? 0 : -1;
  };
  new IntersectionObserver(([e]) => { atcVisible = e.isIntersecting || e.boundingClientRect.top > 0; sync(); }).observe(atc);
  if (footer) new IntersectionObserver(([e]) => { footerVisible = e.isIntersecting; sync(); }).observe(footer);
}

async function loadRecommendations() {
  const box = $('[data-recommendations]');
  if (!box || !box.dataset.url) return;
  try {
    const res = await fetch(box.dataset.url);
    if (!res.ok) return;
    const html = await res.text();
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const fresh = doc.querySelector('[data-recommendations]');
    if (fresh && fresh.innerHTML.trim()) { box.innerHTML = fresh.innerHTML; observeReveal(box); }
  } catch { /* recommendations are optional */ }
}
