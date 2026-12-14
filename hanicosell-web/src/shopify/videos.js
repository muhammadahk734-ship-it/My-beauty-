import { $, $$, reducedMotion } from '../js/ui.js';

/* Video cards: muted autoplay while on screen (unless reduced motion), pause off screen, manual play/pause button. */
export function initVideoCards() {
  const cards = $$('[data-video-card]').filter((c) => $('video', c));
  if (!cards.length) return;

  const setBtn = (card, playing) => {
    const btn = $('[data-video-toggle]', card);
    if (!btn) return;
    btn.setAttribute('aria-pressed', String(playing));
    $('[data-icon-play]', btn).hidden = playing;
    $('[data-icon-pause]', btn).hidden = !playing;
    const sr = $('.sr-only', btn);
    if (sr) sr.textContent = sr.textContent.replace(/^(Play|Pause)/, playing ? 'Pause' : 'Play');
  };

  cards.forEach((card) => {
    const video = $('video', card);
    video.muted = true;
    video.playsInline = true;
    video.addEventListener('play', () => setBtn(card, true));
    video.addEventListener('pause', () => setBtn(card, false));
    $('[data-video-toggle]', card)?.addEventListener('click', () => {
      card.dataset.userPaused = video.paused ? '' : '1';
      if (video.paused) video.play().catch(() => {});
      else video.pause();
    });
    const sound = $('[data-video-sound]', card);
    sound?.addEventListener('click', () => {
      const on = video.muted;
      // Only one video plays with sound at a time.
      if (on) cards.forEach((c) => { if (c !== card) { const o = $('video', c); if (!o.muted) $('[data-video-sound]', c)?.click(); } });
      video.muted = !on;
      sound.setAttribute('aria-pressed', String(on));
      $('[data-icon-muted]', sound).hidden = on;
      $('[data-icon-sound]', sound).hidden = !on;
      const sr = $('.sr-only', sound);
      if (sr) sr.textContent = sr.textContent.replace(/^Turn sound (on|off)/, on ? 'Turn sound off' : 'Turn sound on');
      if (on && video.paused) { card.dataset.userPaused = ''; video.play().catch(() => {}); }
    });
  });

  if (reducedMotion() || !('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver((entries) => {
    entries.forEach(({ target, isIntersecting }) => {
      const video = $('video', target);
      if (isIntersecting && !target.dataset.userPaused) video.play().catch(() => {});
      else if (!isIntersecting) video.pause();
    });
  }, { threshold: 0.6 });
  cards.forEach((c) => io.observe(c));
}
