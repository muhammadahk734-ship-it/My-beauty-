import { $$ } from '../js/ui.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/* Validates, then lets Shopify's native customer form submit (saved in admin → Customers, tagged "newsletter"). */
export function initShopifyNewsletter() {
  $$('#hc-newsletter').forEach((form) => {
    form.noValidate = true;
    const input = form.querySelector('input[type="email"]');
    const msg = form.querySelector('[data-newsletter-msg]');
    const mq = window.matchMedia('(max-width: 1023px)');
    const desktopPh = input.getAttribute('placeholder');
    const setPh = () => { input.placeholder = (mq.matches && input.dataset.placeholderMobile) || desktopPh; };
    setPh();
    mq.addEventListener?.('change', setPh);
    const showError = (text) => { msg.textContent = text; msg.className = 'font-body text-body-md mt-gutter-sm text-error'; };
    input.addEventListener('input', () => {
      if (input.getAttribute('aria-invalid') === 'true' && EMAIL_RE.test(input.value.trim())) {
        input.removeAttribute('aria-invalid');
        msg.textContent = '';
      }
    });
    form.addEventListener('submit', (e) => {
      const email = input.value.trim();
      if (!EMAIL_RE.test(email)) {
        e.preventDefault();
        input.setAttribute('aria-invalid', 'true');
        showError(email ? 'Please enter a valid email address, like name@example.com.' : 'Please enter your email address.');
        input.focus();
      }
    });
    if (msg.textContent.trim()) form.scrollIntoView({ block: 'center' });
  });
}
