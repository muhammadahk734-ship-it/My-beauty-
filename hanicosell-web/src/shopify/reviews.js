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
  // Judge.me version (sections/hc-product-reviews.liquid) or the own version (hc-product-reviews-own.liquid).
  if ($('#judgeme_product_reviews', root)) { initJudgeme(); return; }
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

/** Judge.me version: our button follows Judge.me's own write link and opens its form. */
function initJudgeme() {
  const root = $('[data-reviews]');
  if (!root) return;
  const btn = $('[data-review-write]', root);
  const widget = $('#judgeme_product_reviews', root);
  if (!btn || !widget) return;

  const link = () => $('.jdgm-write-rev-link', widget);
  // Follow Judge.me: show our button only while Judge.me shows its own write link
  // (it hides it until it is ready, or when only verified buyers may review).
  const sync = () => {
    const l = link();
    btn.hidden = !(l && window.jdgm && getComputedStyle(l).display !== 'none');
  };
  sync();
  const mo = new MutationObserver(sync);
  mo.observe(widget, { childList: true, subtree: true, attributes: true, attributeFilter: ['style', 'class'] });
  window.addEventListener('load', () => setTimeout(sync, 1500), { once: true });

  btn.addEventListener('click', () => {
    const l = link();
    if (!l) return;
    l.click();
    // Bring the form Judge.me opens into view.
    // Older Judge.me widgets open the form inline; bring it into view. Newer ones open a pop-up.
    setTimeout(() => {
      const form = $('.jdgm-form-wrapper', widget) || $('.jdgm-form', widget);
      if (form && form.offsetParent) form.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 300);
  });
}
