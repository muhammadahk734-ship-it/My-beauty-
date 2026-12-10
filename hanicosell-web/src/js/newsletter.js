import { $$ } from './ui.js';

/**
 * ┌───────────────────────────────────────────────────────────────────────┐
 * │ CONNECT YOUR EMAIL SERVICE HERE                                       │
 * │ Replace the body of this function with a call to Klaviyo, Mailchimp,  │
 * │ Shopify Customer API, etc. Return { ok: true } only when the service  │
 * │ confirms the signup was saved, or { ok: false, error } on failure.    │
 * │ While it returns { connected: false }, the page never claims success. │
 * └───────────────────────────────────────────────────────────────────────┘
 */
export async function subscribeEmail(email) {
  void email;
  return { connected: false };
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function initNewsletter() {
  $$('[data-newsletter]').forEach((form) => {
    const input = form.querySelector('input[type="email"]');
    const msg = form.querySelector('[data-newsletter-msg]');
    const btn = form.querySelector('button[type="submit"]');

    // Mobile design uses a longer placeholder.
    const mq = window.matchMedia('(max-width: 1023px)');
    const desktopPh = input.getAttribute('placeholder');
    const setPh = () => { input.placeholder = mq.matches ? input.dataset.placeholderMobile : desktopPh; };
    setPh();
    mq.addEventListener?.('change', setPh);

    const show = (text, type) => {
      msg.textContent = text;
      msg.className = `font-body text-body-md mt-gutter-sm ${type === 'error' ? 'text-error' : type === 'success' ? 'text-primary' : 'text-muted-text'}`;
    };

    input.addEventListener('input', () => { if (input.getAttribute('aria-invalid') === 'true' && EMAIL_RE.test(input.value.trim())) { input.removeAttribute('aria-invalid'); show('', ''); } });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = input.value.trim();
      if (!EMAIL_RE.test(email)) {
        input.setAttribute('aria-invalid', 'true');
        show(email ? 'Please enter a valid email address, like name@example.com.' : 'Please enter your email address.', 'error');
        input.focus();
        return;
      }
      input.removeAttribute('aria-invalid');
      btn.disabled = true;
      try {
        const res = await subscribeEmail(email);
        if (res?.connected === false) {
          show('Thank you! Our private list opens soon — please check back shortly.', 'info');
        } else if (res?.ok) {
          show('You’re on the list. Watch your inbox for early access.', 'success');
          form.reset();
        } else {
          show(res?.error || 'Something went wrong. Please try again.', 'error');
        }
      } catch {
        show('Something went wrong. Please try again.', 'error');
      } finally {
        btn.disabled = false;
      }
    });
  });
}
