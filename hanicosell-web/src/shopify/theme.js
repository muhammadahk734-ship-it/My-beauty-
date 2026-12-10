import { $, readSettings, trackHeaderHeight, initDrawers, open } from '../js/ui.js';
import { initCatalog } from '../js/catalog.js';
import { initCopyCode } from '../js/offer.js';
import { initShopifyCart } from './cart.js';
import { initShopifyNewsletter } from './newsletter.js';
import { initVideoCards } from './videos.js';

function init() {
  const settings = readSettings();
  const headerHeight = trackHeaderHeight();
  initDrawers();
  initShopifyCart(settings);
  initCatalog(headerHeight);
  initShopifyNewsletter();
  initCopyCode();
  initVideoCards();
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-menu-open]');
    if (btn) open($('#mobile-menu'), btn);
  });
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
