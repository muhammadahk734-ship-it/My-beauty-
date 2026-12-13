import { $, $$ } from '../js/ui.js';

const WORDS = ['', 'Not for me', 'Could be better', 'It’s okay', 'Really like it', 'Love it!'];

/**
 * Product reviews. Own version ([data-reviews] in sections/hc-product-reviews-own.liquid):
 * write-a-review panel with a tap-to-rate star input, light form checks, "Show more" paging
 * and a photo viewer. The form itself is Shopify's contact form (normal POST).
 */
export function initReviews() {
  const root = $('[data-reviews]');
  if (!root) return;
  // Judge.me version (sections/hc-product-reviews.liquid): Judge.me runs the widget, we add the card row.
  if ($('[data-review-app]', root)) { initJudgemeCards(root); return; }
  initForm(root);
  initPaging(root);
  initLightbox(root);
}

function initForm(root) {
  const panel = $('[data-review-form]', root);
  const btn = $('[data-review-write]', root);
  if (!panel || !btn) return;

  const open = (focus = true) => {
    panel.hidden = false;
    btn.setAttribute('aria-expanded', 'true');
    requestAnimationFrame(() => panel.classList.add('is-open'));
    if (focus) {
      panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setTimeout(() => $('[data-star] input', panel)?.focus({ preventScroll: true }), 350);
    }
  };
  const close = () => {
    panel.classList.remove('is-open');
    panel.hidden = true;
    btn.setAttribute('aria-expanded', 'false');
    btn.focus();
  };
  btn.addEventListener('click', () => (panel.hidden ? open() : close()));
  $('[data-review-close]', panel)?.addEventListener('click', close);

  // After Shopify posts the form the page reloads: show the thank-you (or errors) right away.
  const posted = $('[data-review-posted]', panel);
  if (posted || $('.pdp-rev-error', panel) || /contact_posted=true/.test(location.search)) {
    open(false);
    root.scrollIntoView({ block: 'start' });
    (posted || panel).focus?.({ preventScroll: true });
  }

  // Star input: highlight up to the hovered / chosen star.
  const stars = $$('[data-star]', panel);
  const text = $('[data-star-text]', panel);
  const chosen = () => Number($('[data-star] input:checked', panel)?.dataset.value || 0);
  const paint = (n) => {
    stars.forEach((s) => s.classList.toggle('is-on', Number(s.dataset.star) <= n));
    if (text) text.textContent = n ? WORDS[n] : 'Tap to rate';
  };
  stars.forEach((s) => {
    s.addEventListener('mouseenter', () => paint(Number(s.dataset.star)));
    s.addEventListener('mouseleave', () => paint(chosen()));
    $('input', s).addEventListener('change', () => {
      paint(chosen());
      s.classList.add('is-pop');
      setTimeout(() => s.classList.remove('is-pop'), 300);
      const hint = $('[data-error-for="stars"]', panel);
      if (hint) hint.hidden = true;
    });
  });

  // Friendly checks before Shopify's own (it still validates on the server).
  const form = $('form', panel);
  form?.addEventListener('submit', (e) => {
    let firstBad = null;
    if (!chosen()) {
      const hint = $('[data-error-for="stars"]', panel);
      if (hint) hint.hidden = false;
      firstBad = firstBad || $('[data-star] input', panel);
    }
    $$('input[required]:not([type=radio]), textarea[required]', form).forEach((f) => {
      const bad = !f.checkValidity();
      f.classList.toggle('is-invalid', bad);
      f.setAttribute('aria-invalid', String(bad));
      if (bad && !firstBad) firstBad = f;
    });
    if (firstBad) {
      e.preventDefault();
      firstBad.focus();
      return;
    }
    const submit = $('[type=submit]', form);
    if (submit) { submit.disabled = true; $('span', submit).textContent = 'Sending…'; }
  });
  form?.addEventListener('input', (e) => {
    if (e.target.classList.contains('is-invalid') && e.target.checkValidity()) {
      e.target.classList.remove('is-invalid');
      e.target.setAttribute('aria-invalid', 'false');
    }
  });
}

function initPaging(root) {
  const cards = $$('[data-review]', root);
  const more = $('[data-review-more]', root);
  const size = Number(root.dataset.pageSize) || 5;
  let shown = size;
  const apply = () => cards.forEach((c, i) => { c.hidden = i >= shown; });
  apply();
  more?.addEventListener('click', () => {
    const first = cards[shown];
    shown += size;
    apply();
    if (shown >= cards.length) more.hidden = true;
    first?.setAttribute('tabindex', '-1');
    first?.focus({ preventScroll: false });
  });
}

function initLightbox(root) {
  const dlg = $('[data-review-lightbox]', root);
  const img = $('[data-review-lightbox-img]', root);
  if (!dlg || !img || typeof dlg.showModal !== 'function') return;
  root.addEventListener('click', (e) => {
    const t = e.target.closest('[data-review-photo]');
    if (!t) return;
    img.src = t.dataset.reviewPhoto;
    dlg.showModal();
  });
  $('[data-review-lightbox-close]', dlg)?.addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
}

/**
 * Judge.me version: arrows for the row of review cards, and a sharper photo when the card shows
 * it large (Judge.me asks for a 160px thumbnail). Judge.me re-renders its list, so this watches it.
 */
function initJudgemeCards(root) {
  const box = $('.pdp-rev', root);
  const app = $('[data-review-app]', root);
  if (!box || !app) return;
  const nav = $('[data-rev-nav]', root);
  const prev = $('[data-rev-prev]', root);
  const next = $('[data-rev-next]', root);
  const cover = box.dataset.revPhotos === 'cover';
  const list = () => $('.jdgm-review-list', app);

  const syncNav = () => {
    const l = list();
    if (!nav || !l) return;
    const max = l.scrollWidth - l.clientWidth;
    nav.hidden = max < 8;
    prev.disabled = l.scrollLeft < 8;
    next.disabled = l.scrollLeft > max - 8;
  };
  const WIDTH = /([?&]width=)\d+/;
  const sharpen = () => {
    if (!cover) return;
    $$('.jm-review-item .jm-cluster > .jm-box:first-child .jm-media-thumbnail-list__thumbnail img', app).forEach((img) => {
      if (img.dataset.hcSharp || !WIDTH.test(img.src)) return;
      img.dataset.hcSharp = '1';
      const at = (w) => img.src.replace(WIDTH, (m, key) => key + w);
      img.srcset = `${at(480)} 1x, ${at(960)} 2x`;
    });
  };
  let bound = null;
  const update = () => {
    const l = list();
    if (l && l !== bound) { bound = l; l.addEventListener('scroll', syncNav, { passive: true }); }
    sharpen();
    syncNav();
  };
  let raf = 0;
  new MutationObserver(() => { cancelAnimationFrame(raf); raf = requestAnimationFrame(update); }).observe(app, { childList: true, subtree: true });
  window.addEventListener('resize', syncNav, { passive: true });
  update();

  const step = (dir) => {
    const l = list();
    if (!l) return;
    const card = $('.jm-review-item', l);
    const by = card ? card.getBoundingClientRect().width + 16 : l.clientWidth * 0.8;
    l.scrollBy({ left: dir * by, behavior: 'smooth' });
  };
  prev?.addEventListener('click', () => step(-1));
  next?.addEventListener('click', () => step(1));
}
