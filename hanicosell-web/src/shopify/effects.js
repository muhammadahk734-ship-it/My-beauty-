import { $, $$, reducedMotion } from '../js/ui.js';

let io;

/** Fades elements marked data-reveal in as they scroll into view. Safe to call again for new content. */
export function observeReveal(root = document) {
  const els = $$('[data-reveal]:not(.is-in)', root);
  // Stagger children of [data-reveal-stagger] containers.
  $$('[data-reveal-stagger]', root).forEach((group) => {
    $$(':scope > [data-reveal]', group).forEach((el, i) => el.style.setProperty('--d', String(i % 8)));
  });
  if (reducedMotion() || !('IntersectionObserver' in window)) {
    els.forEach((el) => el.classList.add('is-in'));
    return;
  }
  if (!io) {
    io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        // Cards in a sideways-scrolling row are revealed together, so off-screen ones are ready when swiped to.
        const row = e.target.closest('.review-row');
        const group = row ? $$('[data-reveal]', row) : [e.target];
        group.forEach((el) => { el.classList.add('is-in'); io.unobserve(el); });
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  }
  // Anything already on screen shows immediately (no flash), the rest waits for scroll.
  const vh = window.innerHeight;
  els.forEach((el) => {
    const r = el.getBoundingClientRect();
    if (r.top < vh * 0.92 && r.bottom > 0 && (r.left < window.innerWidth || !el.closest('.review-row'))) el.classList.add('is-in');
    else io.observe(el);
  });
  document.documentElement.classList.add('reveal-ready');
}

function initHeaderScroll() {
  const header = $('#site-header');
  const toTop = $('[data-to-top]');
  let ticking = false;
  const update = () => {
    const y = window.scrollY;
    header?.classList.toggle('is-scrolled', y > 8);
    toTop?.classList.toggle('is-visible', y > 900);
    ticking = false;
  };
  window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  update();
  toTop?.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: reducedMotion() ? 'auto' : 'smooth' });
    $('#main')?.focus?.({ preventScroll: true });
  });
}

/** Bumps the cart count badges whenever their number changes. */
function initCountBump() {
  if (!('MutationObserver' in window)) return;
  $$('[data-cart-count]').forEach((el) => {
    let last = el.textContent;
    new MutationObserver(() => {
      if (el.textContent === last) return;
      last = el.textContent;
      const badge = el.closest('[data-count-badge]') || el;
      badge.classList.remove('is-bumping');
      void badge.offsetWidth;
      badge.classList.add('is-bumping');
    }).observe(el, { childList: true, characterData: true, subtree: true });
  });
}

export function initEffects() {
  observeReveal();
  initHeaderScroll();
  initCountBump();
  // Theme editor: re-run when a section is re-rendered.
  document.addEventListener('shopify:section:load', (e) => observeReveal(e.target));
}
