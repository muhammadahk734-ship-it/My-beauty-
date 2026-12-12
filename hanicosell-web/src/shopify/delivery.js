import { $ } from '../js/ui.js';

/*
 * Estimated delivery box on the product page (sections/hc-main-product.liquid, [data-delivery]).
 * Days are counted in the store's time zone (data-offset, minutes from UTC) so the cut-off is the
 * warehouse's, not the shopper's. "Business days" skip the weekend days listed in data-skip
 * (0 = Sunday … 6 = Saturday) and the holiday dates in data-holidays (YYYY-MM-DD, comma separated).
 *
 *   start    = today, or the next business day when it is past the cut-off or not a business day
 *   ships    = start + processing business days
 *   arrives  = start + min … start + max business days (the delivery window counts from the order)
 */
const DAY = 86400000;

export function initDelivery() {
  const box = $('[data-delivery]');
  if (!box) return;
  const d = box.dataset;
  const min = Math.max(0, Number(d.min) || 0);
  const max = Math.max(min, Number(d.max) || min);
  const processing = Math.max(0, Number(d.processing) || 0);
  const cutoff = Number(d.cutoff); // hour 0-23 in store time, NaN = no cut-off
  const offset = Number(d.offset) || 0;
  const skip = new Set((d.skip || '').split(',').filter(Boolean).map(Number));
  const holidays = new Set((d.holidays || '').split(',').map((s) => s.trim()).filter(Boolean));
  const locale = document.documentElement.lang || undefined;

  // "Store dates" are Date objects whose UTC fields hold the store's local calendar date and time.
  const storeNow = () => new Date(Date.now() + offset * 60000);
  const key = (dt) => dt.toISOString().slice(0, 10);
  const isBusiness = (dt) => !skip.has(dt.getUTCDay()) && !holidays.has(key(dt));
  const midnight = (dt) => new Date(Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth(), dt.getUTCDate()));
  function addBusiness(dt, n) {
    let out = new Date(dt);
    let left = n;
    let guard = 0;
    while (left > 0 && guard++ < 400) {
      out = new Date(out.getTime() + DAY);
      if (isBusiness(out)) left--;
    }
    return out;
  }
  function nextBusiness(dt) {
    let out = new Date(dt);
    let guard = 0;
    while (!isBusiness(out) && guard++ < 60) out = new Date(out.getTime() + DAY);
    return out;
  }
  const fmt = (dt, opts) => new Intl.DateTimeFormat(locale, { timeZone: 'UTC', ...opts }).format(dt);
  const short = (dt) => fmt(dt, { weekday: 'short', month: 'short', day: 'numeric' });
  const dayMonth = (dt) => fmt(dt, { month: 'short', day: 'numeric' });

  function render() {
    const now = storeNow();
    const today = midnight(now);
    const beforeCutoff = Number.isNaN(cutoff) || now.getUTCHours() < cutoff;
    const start = isBusiness(today) && beforeCutoff ? today : nextBusiness(new Date(today.getTime() + DAY));
    const ships = addBusiness(start, processing);
    const from = addBusiness(start, min);
    const to = addBusiness(start, max);

    const same = key(from) === key(to);
    $('[data-delivery-range]', box).textContent = same ? short(from) : `${short(from)} – ${short(to)}`;
    $('[data-delivery-step="ordered"]', box).textContent = fmt(today, { month: 'short', day: 'numeric' });
    $('[data-delivery-step="ships"]', box).textContent = key(ships) === key(today) ? 'Today' : dayMonth(ships);
    $('[data-delivery-step="arrives"]', box).textContent = same ? dayMonth(from) : `${dayMonth(from)} – ${dayMonth(to)}`;

    // Countdown to today's cut-off, only while today still counts.
    const timer = $('[data-delivery-timer]', box);
    if (timer) {
      const counts = !Number.isNaN(cutoff) && isBusiness(today) && beforeCutoff;
      timer.hidden = !counts;
      if (counts) {
        const left = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate(), cutoff) - now.getTime();
        const h = Math.floor(left / 3600000);
        const m = Math.max(1, Math.ceil((left % 3600000) / 60000));
        $('[data-delivery-left]', timer).textContent = h > 0 ? `${h}h ${m}m` : `${m} min`;
        $('[data-delivery-by]', timer).textContent = dayMonth(to);
      }
    }
    box.classList.add('is-ready');
  }

  render();
  // Keep the countdown and dates right while the page stays open.
  setInterval(render, 30000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) render(); });
}
