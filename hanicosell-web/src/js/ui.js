export const $ = (s, c = document) => c.querySelector(s);
export const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
export const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function readSettings() {
  try { return JSON.parse($('#site-settings')?.textContent || '{}'); } catch { return {}; }
}

/* Keeps --header-h in sync so anchors and scroll-to land below the sticky header. */
export function trackHeaderHeight() {
  const header = $('#site-header') || $('header');
  if (!header) return () => 0;
  const set = () => document.documentElement.style.setProperty('--header-h', `${header.offsetHeight}px`);
  set();
  if ('ResizeObserver' in window) new ResizeObserver(set).observe(header);
  return () => header.offsetHeight;
}

export function scrollToEl(el, headerHeight) {
  const top = el.getBoundingClientRect().top + window.scrollY - headerHeight() - 16;
  window.scrollTo({ top, behavior: reducedMotion() ? 'auto' : 'smooth' });
}

let toastTimer;
export function toast(msg) {
  const el = $('[data-toast]');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('is-visible'), 2200);
}

/* ---------- Drawers (menu + cart): X button, Escape, tap outside, focus trap ---------- */
const FOCUSABLE = 'a[href],button:not([disabled]),input,select,textarea,[tabindex]:not([tabindex="-1"])';
let openDrawer = null;
let returnFocus = null;

export function open(drawer, opener) {
  if (!drawer) return;
  if (openDrawer && openDrawer !== drawer) close(openDrawer, false);
  returnFocus = opener || document.activeElement;
  drawer.classList.add('is-open');
  drawer.setAttribute('aria-hidden', 'false');
  drawer.removeAttribute('inert');
  document.documentElement.style.overflow = 'hidden';
  openDrawer = drawer;
  $$('[aria-controls="' + drawer.id + '"]').forEach((b) => b.setAttribute('aria-expanded', 'true'));
  const first = $$(FOCUSABLE, $('[role="dialog"]', drawer)).find((n) => !n.disabled);
  requestAnimationFrame(() => first?.focus());
}

export function close(drawer = openDrawer, restore = true) {
  if (!drawer) return;
  drawer.classList.remove('is-open');
  drawer.setAttribute('aria-hidden', 'true');
  drawer.setAttribute('inert', '');
  document.documentElement.style.overflow = '';
  $$('[aria-controls="' + drawer.id + '"]').forEach((b) => b.setAttribute('aria-expanded', 'false'));
  if (openDrawer === drawer) openDrawer = null;
  if (restore) returnFocus?.focus?.();
}

export function initDrawers() {
  $$('[data-drawer]').forEach((d) => d.setAttribute('inert', ''));
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-drawer-close]')) { close(); return; }
    if (e.target.closest('[data-drawer-link]')) close(undefined, false);
  });
  document.addEventListener('keydown', (e) => {
    if (!openDrawer) return;
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    if (e.key !== 'Tab') return;
    const items = $$(FOCUSABLE, $('[role="dialog"]', openDrawer)).filter((n) => !n.disabled && n.offsetParent !== null);
    if (!items.length) return;
    const first = items[0], last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
}
