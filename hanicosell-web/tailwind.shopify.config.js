// Same design tokens as tailwind.config.js, scanning the Shopify theme files instead of the Vite pages.
import base from './tailwind.config.js';

export default {
  ...base,
  content: [
    '../layout/hanicosell.liquid',
    '../sections/hc-*.liquid',
    '../snippets/hc-*.liquid',
    './src/js/**/*.js',
    './src/shopify/**/*.js',
  ],
};
