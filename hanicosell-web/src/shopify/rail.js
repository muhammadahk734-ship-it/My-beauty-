import { $, $$ } from '../js/ui.js';

/**
 * Horizontal card rows: [data-rail] holds a scrollable [data-rail-track], and optional
 * [data-rail-prev] / [data-rail-next] buttons inside [data-rail-nav]. The nav shows only when the
 * row overflows; the buttons move one card at a time. Swipe and scroll stay native (CSS snap).
 */
export function initRails() {
  $$('[data-rail]').forEach((rail) => {
    const track = $('[data-rail-track]', rail);
    if (!track) return;
    const nav = $('[data-rail-nav]', rail);
    const prev = $('[data-rail-prev]', rail);
    const next = $('[data-rail-next]', rail);

    const sync = () => {
      const max = track.scrollWidth - track.clientWidth;
      if (nav) nav.hidden = max < 8;
      if (prev) prev.disabled = track.scrollLeft < 8;
      if (next) next.disabled = track.scrollLeft > max - 8;
    };
    const step = (dir) => {
      const card = track.firstElementChild;
      const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
      const by = card ? card.getBoundingClientRect().width + gap : track.clientWidth * 0.8;
      track.scrollBy({ left: dir * by, behavior: 'smooth' });
    };
    prev?.addEventListener('click', () => step(-1));
    next?.addEventListener('click', () => step(1));
    track.addEventListener('scroll', sync, { passive: true });
    if ('ResizeObserver' in window) new ResizeObserver(sync).observe(track);
    sync();
  });
}
