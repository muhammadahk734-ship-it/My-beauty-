import { $, readSettings, trackHeaderHeight, initDrawers, open } from '../js/ui.js';
import { initCatalog } from '../js/catalog.js';
import { initCopyCode } from '../js/offer.js';
import { initShopifyCart } from './cart.js';
import { initShopifyNewsletter } from './newsletter.js';
import { initVideoCards } from './videos.js';
import { initProduct } from './product.js';
import { initEffects } from './effects.js';
import { initBundle } from './bundle.js';
import { initDelivery } from './delivery.js';
import { initPack } from './pack.js';
import { initOffer } from './offer.js';
import { initReviews } from './reviews.js';
import { initRails } from './rail.js';
import { initResults } from './results.js';

function init() {
  const settings = readSettings();
  const headerHeight = trackHeaderHeight();
  initEffects();
  initDrawers();
  const cart = initShopifyCart(settings);
  initCatalog(headerHeight);
  initShopifyNewsletter();
  initCopyCode();
  initVideoCards();
  if (cart.addToCart) initProduct(cart);
  initBundle(cart);
  initDelivery();
  initReviews();
  initRails();
  initResults();
  if (cart.formatMoney) { initPack(cart); initOffer(cart); }
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-menu-open]');
    if (btn) open($('#mobile-menu'), btn);
  });
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
