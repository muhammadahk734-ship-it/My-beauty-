import './js/fonts.js';
import './styles/main.css';
import { $, readSettings, trackHeaderHeight, initDrawers, open } from './js/ui.js';
import { initCart } from './js/cart.js';
import { initCatalog } from './js/catalog.js';
import { initNewsletter } from './js/newsletter.js';
import { initCopyCode } from './js/offer.js';

const settings = readSettings();
const headerHeight = trackHeaderHeight();
initDrawers();
initCart(settings);
initCatalog(headerHeight);
initNewsletter();
initCopyCode();

document.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-menu-open]');
  if (btn) open($('#mobile-menu'), btn);
});

// Local preview helper: add ?samples to the URL to outline design-sample (unverified) items.
if (import.meta.env.DEV && new URLSearchParams(location.search).has('samples')) {
  document.documentElement.classList.add('show-unverified');
}
