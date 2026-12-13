import { $ } from '../js/ui.js';

/**
 * Product reviews section ([data-reviews]). Shows our "Write a review" button once Judge.me's widget
 * has loaded, and opens Judge.me's own form with it. Without the Judge.me app embed the button stays hidden.
 */
export function initReviews() {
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
