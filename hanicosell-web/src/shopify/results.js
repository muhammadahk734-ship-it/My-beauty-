import { $, $$, reducedMotion } from '../js/ui.js';

/**
 * Before / after compare (sections/hc-results.liquid). The divider follows:
 * the hidden range input (keyboard + screen readers), a drag on the round handle,
 * or a tap on the photo. A drag that starts on the photo itself still scrolls the card row.
 * Each card sweeps once when it first comes into view, to show it can be dragged.
 */
export function initResults() {
  const frames = $$('[data-res-compare]');
  if (!frames.length) return;

  frames.forEach((frame) => {
    const range = $('[data-res-range]', frame);
    const knob = $('[data-res-knob]', frame);
    const set = (pct) => {
      const v = Math.max(0, Math.min(100, pct));
      frame.style.setProperty('--pos', v + '%');
      if (range) range.value = String(Math.round(v));
    };
    const fromX = (x) => {
      const r = frame.getBoundingClientRect();
      return ((x - r.left) / r.width) * 100;
    };

    range?.addEventListener('input', () => set(Number(range.value)));

    knob?.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      knob.setPointerCapture(e.pointerId);
      const move = (ev) => set(fromX(ev.clientX));
      const up = () => {
        knob.removeEventListener('pointermove', move);
        knob.removeEventListener('pointerup', up);
        knob.removeEventListener('pointercancel', up);
      };
      knob.addEventListener('pointermove', move);
      knob.addEventListener('pointerup', up);
      knob.addEventListener('pointercancel', up);
    });

    // A tap (not a swipe) on the photo moves the divider there.
    let down = null;
    frame.addEventListener('pointerdown', (e) => { if (!knob?.contains(e.target)) down = { x: e.clientX, y: e.clientY }; });
    frame.addEventListener('pointerup', (e) => {
      if (down && Math.abs(e.clientX - down.x) < 6 && Math.abs(e.clientY - down.y) < 6) {
        frame.classList.add('is-easing');
        set(fromX(e.clientX));
        setTimeout(() => frame.classList.remove('is-easing'), 350);
      }
      down = null;
    });
  });

  if (reducedMotion() || !('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      io.unobserve(entry.target);
      const f = entry.target;
      const steps = [32, 68, 50];
      f.classList.add('is-easing');
      steps.forEach((v, i) => setTimeout(() => {
        f.style.setProperty('--pos', v + '%');
        if (i === steps.length - 1) setTimeout(() => f.classList.remove('is-easing'), 450);
      }, 250 + i * 450));
    });
  }, { threshold: 0.6 });
  frames.forEach((f) => io.observe(f));
}
