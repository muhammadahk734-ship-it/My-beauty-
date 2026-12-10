/**
 * Server-side (build-time) renderer. Runs in Node through the Vite plugin in vite.config.js —
 * never shipped to the browser. Turns src/data/content.js into the page HTML.
 */
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import sharp from 'sharp';
import * as C from '../data/content.js';

const ROOT = resolve(import.meta.dirname, '../..');
const ICON_DIR = resolve(ROOT, 'node_modules/@material-symbols/svg-400/outlined');
const ASSET_DIR = resolve(ROOT, 'src/assets');

/* ---------- helpers ---------- */
const esc = (s = '') => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const cx = (...a) => a.filter(Boolean).join(' ');

const iconCache = new Map();
/** Inline Material Symbols Outlined SVG (same glyphs as the icon font, without the 300 KB+ font). */
export function icon(name, cls = 'w-5 h-5', { fill = false, label } = {}) {
  const key = fill ? `${name}-fill` : name;
  if (!iconCache.has(key)) {
    const file = resolve(ICON_DIR, `${key}.svg`);
    const svg = readFileSync(existsSync(file) ? file : resolve(ICON_DIR, `${name}.svg`), 'utf8');
    iconCache.set(key, svg.match(/<path[^>]*\/>/g).join(''));
  }
  const a11y = label ? `role="img" aria-label="${esc(label)}"` : 'aria-hidden="true" focusable="false"';
  return `<svg class="${cls} shrink-0" viewBox="0 -960 960 960" fill="currentColor" ${a11y}>${iconCache.get(key)}</svg>`;
}

async function loadImages() {
  const map = {};
  if (!existsSync(ASSET_DIR)) return map;
  const files = readdirSync(ASSET_DIR).filter((f) => f.endsWith('.webp'));
  for (const f of files.filter((f) => !/-\d+w\.webp$/.test(f))) {
    const name = f.replace(/\.webp$/, '');
    const { width, height } = await sharp(resolve(ASSET_DIR, f)).metadata();
    const variants = files
      .map((v) => v.match(new RegExp(`^${name}-(\\d+)w\\.webp$`)))
      .filter(Boolean)
      .map((m) => `/src/assets/${m[0]} ${m[1]}w`);
    const srcset = variants.length ? [...variants, `/src/assets/${f} ${width}w`].join(', ') : '';
    map[name] = { src: `/src/assets/${f}`, width, height, srcset };
  }
  return map;
}

function makeCtx(images, showUnverified) {
  const s = C.settings;
  const fmt = (n, decimals) =>
    new Intl.NumberFormat(s.locale, {
      style: 'currency', currency: s.currency,
      minimumFractionDigits: decimals ?? (Number.isInteger(n) ? 0 : 2),
      maximumFractionDigits: decimals ?? 2,
    }).format(n);
  const fill = (t = '') => t
    .replaceAll('{threshold}', fmt(s.freeShippingThreshold, 0))
    .replaceAll('{code}', s.discountCode)
    .replaceAll('{percent}', s.discountPercent)
    .replaceAll('{year}', new Date().getFullYear());
  /** true if the item may be shown in this build */
  const ok = (x) => !!x && (x.verified !== false || showUnverified);
  const mark = (x) => (x && x.verified === false ? ' data-unverified' : '');
  return { s, fmt, fill, ok, mark, images, showUnverified };
}

/** Real image, or a clearly labelled placeholder with the same aspect ratio. */
function picture(ctx, name, { alt, cls = '', aspect, eager = false, label, sizes }) {
  const img = name && ctx.images[name];
  if (!img) {
    return `<div class="${cx(aspect, cls, 'img-placeholder flex flex-col items-center justify-center gap-gutter-xs bg-surface-tint text-muted-text text-center p-gutter-md')}" data-placeholder>
      ${icon('image', 'w-7 h-7 opacity-60')}
      <span class="font-label text-label-sm">Image placeholder</span>
      ${label ? `<span class="font-body text-body-md opacity-80 hidden sm:block">${esc(label)}</span>` : ''}
    </div>`;
  }
  return `<img src="${img.src}" width="${img.width}" height="${img.height}" alt="${esc(alt)}" ${img.srcset ? ` srcset="${img.srcset}"` : ''} class="${cx(aspect, cls, 'object-cover')}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async"${sizes ? ` sizes="${sizes}"` : ''}>`;
}

const container = 'max-w-7xl mx-auto px-page-margin md:px-page-margin-desktop';
const btnPrimary = 'inline-flex items-center justify-center rounded-full bg-primary text-on-primary font-label transition-colors duration-state-change ease-state-change hover:bg-lid-accent';
const btnSoft = 'inline-flex items-center justify-center rounded-full bg-surface-soft text-on-surface-soft border border-card-border font-label transition-colors duration-state-change ease-state-change hover:bg-surface-tint';

function stars(n, size) {
  return Array.from({ length: 5 }, (_, i) => icon('star', size, { fill: i < n })).join('');
}

/* ---------- sections ---------- */
function announcement(ctx) {
  const { mobile, desktop } = C.announcement;
  const m = ctx.ok(mobile) ? ctx.fill(mobile.text) : '';
  const d = ctx.ok(desktop) ? ctx.fill(desktop.text) : m;
  if (!m && !d) return '';
  return `<div class="bg-announcement-bar text-on-announcement-bar py-gutter-xs lg:py-gutter-sm px-page-margin lg:px-page-margin-desktop text-center">
    <p class="font-label text-label-sm lg:tracking-wide"><span class="lg:hidden">${esc(m)}</span><span class="hidden lg:inline">${esc(d)}</span></p>
  </div>`;
}

function header(ctx, { hasReviews }) {
  const navLinks = C.nav.filter((n) => !n.requiresReviews || hasReviews);
  const searchInput = (id, cls) => `
    <div class="relative ${cls}">
      ${icon('search', 'w-[18px] h-[18px] text-muted-text absolute left-3 lg:left-3.5 top-1/2 -translate-y-1/2 pointer-events-none')}
      <label for="${id}" class="sr-only">Search products</label>
      <input id="${id}" data-search type="search" autocomplete="off" placeholder="${esc(C.header.searchPlaceholder)}" class="w-full rounded-full bg-product-card border border-card-border pl-9 lg:pl-10 pr-gutter-md py-gutter-xs font-body text-body-md text-body-text placeholder:text-muted-text focus:border-primary focus:ring-primary">
    </div>`;
  const count = `<span data-cart-count class="tabular-nums">0</span>`;
  return `<header id="site-header" class="sticky top-0 z-40 bg-surface/95 backdrop-blur-sm border-b border-card-border">
    <!-- Desktop -->
    <div class="hidden lg:block">
      <div class="max-w-7xl mx-auto px-page-margin-desktop py-gutter-md grid grid-cols-12 items-center gap-gutter-md">
        <div class="col-span-4">${searchInput('header-search', 'max-w-xs')}</div>
        <div class="col-span-4 flex justify-center">
          <a href="/" class="font-display text-headline-lg text-heading tracking-tight">${esc(ctx.s.brand)}</a>
        </div>
        <div class="col-span-4 flex items-center justify-end gap-gutter-sm">
          <a href="${C.header.ritualCta.href}" class="${btnSoft} px-gutter-md py-gutter-xs text-label-sm">${esc(C.header.ritualCta.label)}</a>
          <button type="button" data-cart-open aria-haspopup="dialog" class="${btnPrimary} gap-gutter-xs px-gutter-md py-gutter-xs text-label-sm">
            ${icon('shopping_bag', 'w-4 h-4')}<span>Cart</span>
            <span class="rounded-full bg-surface text-heading px-1.5 py-0.5 font-label text-label-sm">${count}<span class="sr-only"> items</span></span>
          </button>
        </div>
      </div>
      <nav aria-label="Primary" class="border-t border-card-border bg-surface">
        <div class="max-w-7xl mx-auto px-page-margin-desktop py-gutter-sm flex items-center justify-center gap-gutter-xl">
          ${navLinks.map((n) => `<a href="${n.href}" class="font-label text-label-sm text-body-text hover:text-primary transition-colors duration-state-change">${esc(n.label)}</a>`).join('')}
        </div>
      </nav>
    </div>
    <!-- Mobile / tablet -->
    <div class="lg:hidden">
      <div class="px-page-margin md:px-page-margin-desktop py-gutter-sm flex items-center justify-between">
        <button type="button" data-menu-open aria-label="Open menu" aria-controls="mobile-menu" aria-expanded="false" class="tap-target inline-flex items-center justify-center w-10 h-10 rounded-full bg-surface-soft text-heading">${icon('menu')}</button>
        <a href="/" class="font-display text-headline-lg-mobile text-heading">${esc(ctx.s.brand)}</a>
        <button type="button" data-cart-open aria-haspopup="dialog" class="tap-target ${btnPrimary} gap-gutter-xs px-gutter-sm py-gutter-xs text-label-sm">${icon('shopping_bag', 'w-4 h-4')}<span class="sr-only">Cart, </span>${count}<span class="sr-only"> items</span></button>
      </div>
      <div class="px-page-margin md:px-page-margin-desktop pb-gutter-sm">${searchInput('header-search-mobile', '')}</div>
    </div>
  </header>`;
}

function hero(ctx) {
  const h = C.hero;
  const showRating = ctx.ok(h.rating);
  return `<section class="bg-gradient-to-b lg:bg-gradient-to-br from-hero-from to-hero-to">
    <div class="${container} py-gutter-xl lg:py-section-lg grid grid-cols-1 lg:grid-cols-12 items-center gap-gutter-lg lg:gap-gutter-xl">
      <div class="lg:col-span-6 lg:order-2">
        <div class="rounded-md lg:rounded-lg overflow-hidden border border-card-border bg-surface-tint">
          ${picture(ctx, h.image, { alt: h.imageAlt, aspect: 'w-full aspect-[4/3]', eager: true, label: h.placeholderLabel, sizes: '(min-width: 1024px) 608px, 100vw' })}
        </div>
      </div>
      <div class="lg:col-span-6 lg:order-1 flex flex-col items-start gap-gutter-md lg:gap-gutter-lg">
        <span class="inline-flex items-center rounded-full bg-surface-soft border border-card-border px-gutter-md py-gutter-xs font-label text-label-sm uppercase text-muted-text">${esc(h.eyebrow)}</span>
        <h1 class="font-display text-display-lg-mobile lg:text-display-lg text-heading text-balance">
          ${esc(h.titleBefore)} <em class="italic text-italic-accent">${esc(h.titleItalic)}</em> ${esc(h.titleAfter)}
        </h1>
        <p class="font-body text-body-md lg:text-body-lg text-body-text text-pretty max-w-prose">
          <span class="lg:hidden">${esc(h.textMobile)}</span><span class="hidden lg:inline">${esc(h.text)}</span>
        </p>
        <div class="w-full md:w-auto flex flex-col md:flex-row md:items-center gap-gutter-sm lg:gap-gutter-md lg:pt-gutter-xs">
          <a href="${h.primary.href}" class="${btnPrimary} w-full md:w-auto px-gutter-xl py-gutter-md text-label-lg">${esc(h.primary.label)}</a>
          <a href="${h.secondary.href}" class="${btnSoft} hidden md:inline-flex px-gutter-xl py-gutter-md text-label-lg">${esc(h.secondary.label)}</a>
        </div>
        ${showRating ? `<div class="hidden lg:flex items-center gap-gutter-md pt-gutter-sm"${ctx.mark(h.rating)}>
          <div class="flex items-center gap-gutter-xs text-star-rating" role="img" aria-label="${esc(h.rating.label)}">${stars(h.rating.stars, 'w-[18px] h-[18px]')}</div>
          <span class="font-body text-body-md text-muted-text tabular-nums">${esc(h.rating.text)}</span>
        </div>` : ''}
      </div>
    </div>
  </section>`;
}

function trust(ctx) {
  const items = C.trust.filter(ctx.ok);
  if (!items.length) return '';
  return `<section aria-label="Why Hanicosell" class="bg-surface-soft border-y border-card-border">
    <div class="${container} py-gutter-md lg:py-gutter-lg grid grid-cols-2 md:grid-cols-4 gap-gutter-md lg:gap-gutter-lg">
      ${items.map((t) => `<div class="flex items-center lg:justify-center gap-gutter-xs lg:gap-gutter-sm"${ctx.mark(t)}>
        ${icon(t.icon, 'w-[18px] h-[18px] lg:w-[22px] lg:h-[22px] text-lid-accent')}
        <div>
          <p class="font-label text-label-sm lg:text-label-lg text-heading tabular-nums"><span class="lg:hidden">${esc(t.short)}</span><span class="hidden lg:inline">${esc(t.title)}</span></p>
          <p class="hidden lg:block font-body text-body-md text-muted-text">${esc(t.sub)}</p>
        </div>
      </div>`).join('')}
    </div>
  </section>`;
}

function sectionHead(eyebrow, title, extra = '') {
  return `<div class="flex flex-wrap items-end justify-between gap-gutter-md lg:gap-gutter-lg mb-gutter-md lg:mb-gutter-xl">
    <div>
      ${eyebrow ? `<span class="hidden lg:block font-label text-label-sm uppercase text-muted-text mb-gutter-xs">${esc(eyebrow)}</span>` : ''}
      <h2 class="font-headline text-headline-lg-mobile lg:text-headline-lg text-heading text-balance">${esc(title)}</h2>
    </div>
    ${extra}
  </div>`;
}

function categories(ctx) {
  const s = C.categoriesSection;
  const link = `<a href="${s.link.href}" class="hidden lg:inline font-label text-label-lg text-primary hover:text-lid-accent transition-colors duration-state-change">${esc(s.link.label)}</a>`;
  return `<section id="categories" class="${container} py-gutter-xl lg:py-section-lg scroll-mt-header">
    ${sectionHead(s.eyebrow, s.title, link)}
    <div class="grid grid-cols-2 md:grid-cols-4 gap-gutter-md lg:gap-gutter-lg">
      ${C.categories.map((c) => `<a href="#collection" data-category-jump="${c.id}" class="flex flex-col items-center text-center rounded-md bg-surface-tint border border-card-border p-gutter-md lg:p-gutter-xl transition-colors duration-state-change ease-state-change hover:bg-offer-banner">
        <span class="w-12 h-12 lg:w-16 lg:h-16 rounded-full bg-product-card flex items-center justify-center mb-gutter-xs lg:mb-gutter-md text-lid-accent">${icon(c.icon, 'w-[22px] h-[22px] lg:w-7 lg:h-7')}</span>
        <h3 class="font-title text-title-md lg:text-title-lg text-heading lg:mb-gutter-xs">${esc(c.name)}</h3>
        <p class="hidden lg:block font-body text-body-md text-muted-text">${esc(c.text)}</p>
      </a>`).join('')}
    </div>
  </section>`;
}

function productCard(ctx, p, i) {
  const s = C.collectionSection;
  const showCompare = ctx.ok(p.compareAt) && p.compareAt.value > p.price;
  const pct = showCompare ? Math.floor((1 - p.price / p.compareAt.value) * 100) /* rounded down: never overstate a saving */ : 0;
  const showRating = ctx.ok(p.rating);
  const showBadge = ctx.ok(p.badge);
  const hasImg = !!(p.image && ctx.images[p.image]);
  const hover = p.hoverImage && ctx.images[p.hoverImage];
  const searchText = [p.name, p.shortName, p.subtitle, p.concern, p.concernShort, C.categories.find((c) => c.id === p.category)?.name].join(' ').toLowerCase();
  return `<article data-product="${p.id}" data-category="${p.category}" data-search-text="${esc(searchText)}" class="product-card group h-full flex flex-col justify-between rounded-md bg-product-card border border-card-border p-gutter-sm lg:p-gutter-md transition-transform duration-card-lift ease-card-lift hover:-translate-y-0.5">
    <div>
      <div class="relative rounded-DEFAULT bg-surface-tint aspect-[3/4] mb-gutter-sm lg:mb-gutter-md overflow-hidden">
        ${picture(ctx, p.image, { alt: p.imageAlt, aspect: 'w-full h-full', cls: hasImg && !hover ? 'transition-transform duration-card-lift ease-card-lift group-hover:scale-[1.04]' : '', label: '3:4', sizes: '(min-width: 1024px) 280px, 50vw' })}
        ${hover ? `<img src="${hover.src}" width="${hover.width}" height="${hover.height}" alt="" loading="lazy" decoding="async" class="absolute inset-0 w-full h-full object-cover opacity-0 transition-opacity duration-card-lift group-hover:opacity-100">` : ''}
        ${showCompare ? `<span class="lg:hidden absolute top-2 left-2 rounded-full bg-surface-soft px-gutter-xs py-0.5 font-label text-label-sm text-heading tabular-nums"${ctx.mark(p.compareAt)}>${pct}% off</span>` : ''}
        ${showBadge ? `<span class="hidden lg:inline absolute top-3 left-3 rounded-full bg-surface-soft px-gutter-sm py-gutter-xs font-label text-label-sm text-heading"${ctx.mark(p.badge)}>${esc(p.badge.text)}</span>` : ''}
      </div>
      <!-- desktop meta row -->
      <div class="hidden lg:flex items-center justify-between gap-gutter-xs mb-gutter-xs">
        ${showRating ? `<span class="inline-flex items-center gap-gutter-xs font-label text-label-sm text-muted-text tabular-nums"${ctx.mark(p.rating)}>${icon('star', 'w-[15px] h-[15px] text-star-rating', { fill: true })}<span><span class="sr-only">Rated </span>${p.rating.value.toFixed(1)} <span class="sr-only">out of 5, </span>(${p.rating.count}<span class="sr-only"> reviews</span>)</span></span>` : '<span></span>'}
        <span class="font-label text-label-sm text-italic-accent text-right">${esc(p.concern)}</span>
      </div>
      <span class="lg:hidden font-label text-label-sm text-italic-accent block mb-gutter-xs">${esc(p.concernShort)}</span>
      <header class="mb-gutter-xs lg:mb-gutter-sm">
        <h3 class="font-title text-title-md text-heading"><span class="lg:hidden">${esc(p.shortName)}</span><span class="hidden lg:inline">${esc(p.name)}</span></h3>
        <p class="hidden lg:block font-body text-body-md text-muted-text">${esc(p.subtitle)}</p>
      </header>
      <!-- desktop price row -->
      <div class="hidden lg:flex items-center gap-gutter-sm mb-gutter-md">
        <span class="font-title text-title-md text-heading tabular-nums">${ctx.fmt(p.price, 2)}</span>
        ${showCompare ? `<span class="font-body text-body-md text-muted-text line-through tabular-nums"${ctx.mark(p.compareAt)}><span class="sr-only">Was </span>${ctx.fmt(p.compareAt.value, 2)}</span>
        <span class="rounded-full bg-offer-banner text-heading px-gutter-sm py-0.5 font-label text-label-sm tabular-nums"${ctx.mark(p.compareAt)}>${pct}% off</span>` : ''}
      </div>
      <!-- mobile price row -->
      <div class="lg:hidden flex items-center justify-between mb-gutter-sm">
        <div class="flex items-baseline gap-gutter-xs">
          <span class="font-label text-label-lg text-heading tabular-nums">${ctx.fmt(p.price)}</span>
          ${showCompare ? `<span class="font-body text-body-md text-muted-text line-through tabular-nums"${ctx.mark(p.compareAt)}><span class="sr-only">Was </span>${ctx.fmt(p.compareAt.value)}</span>` : ''}
        </div>
        ${showRating ? `<span class="inline-flex items-center gap-gutter-xs font-label text-label-sm text-muted-text tabular-nums"${ctx.mark(p.rating)}>${icon('star', 'w-[14px] h-[14px] text-star-rating', { fill: true })}<span><span class="sr-only">Rated </span>${p.rating.value.toFixed(1)}</span></span>` : ''}
      </div>
    </div>
    <footer>
      <button type="button" data-add-to-cart="${p.id}" class="tap-target add-to-cart-btn w-full inline-flex items-center justify-center rounded-full bg-surface-soft text-on-surface-soft px-gutter-sm lg:px-gutter-lg py-gutter-xs lg:py-gutter-sm font-label text-label-sm lg:text-label-lg transition-colors duration-state-change ease-state-change hover:bg-primary hover:text-on-primary">
        <span data-label>Add to Cart</span><span class="sr-only">: ${esc(p.name)}</span>
      </button>
    </footer>
  </article>`;
}

function collection(ctx) {
  const s = C.collectionSection;
  const chip = (id, label, labelMobile, active) => `<button type="button" data-filter="${id}" aria-pressed="${active}" class="filter-chip tap-target relative inline-flex items-center justify-center rounded-full px-gutter-md lg:px-gutter-lg py-gutter-xs lg:py-gutter-sm font-label text-label-sm lg:text-label-lg transition-colors duration-state-change ease-state-change">
      <span class="lg:hidden">${esc(labelMobile)}</span><span class="hidden lg:inline">${esc(label)}</span>
    </button>`;
  const chips = `<div class="flex flex-wrap items-center gap-gutter-xs lg:gap-gutter-sm" role="group" aria-label="Filter products by category">
      ${chip('all', s.allChip, s.allChipMobile, true)}
      ${C.categories.map((c) => chip(c.id, c.chip, c.chipMobile, false)).join('')}
    </div>`;
  return `<section id="collection" class="${container} pb-gutter-xl lg:pb-section-lg scroll-mt-header">
    <div class="flex flex-col lg:flex-row lg:flex-wrap lg:items-end lg:justify-between gap-gutter-md lg:gap-gutter-lg mb-gutter-lg lg:mb-gutter-xl">
      <div>
        <span class="hidden lg:block font-label text-label-sm uppercase text-muted-text mb-gutter-xs">${esc(s.eyebrow)}</span>
        <h2 class="font-headline text-headline-lg-mobile lg:text-headline-lg text-heading text-balance">${esc(s.title)}</h2>
      </div>
      ${chips}
    </div>
    <p data-results-status class="sr-only" aria-live="polite"></p>
    <div data-product-grid class="grid grid-cols-2 lg:grid-cols-4 gap-gutter-md lg:gap-gutter-lg items-stretch">
      ${C.products.map((p, i) => productCard(ctx, p, i)).join('')}
    </div>
    <div data-empty hidden class="rounded-md bg-product-card border border-card-border p-gutter-xl text-center">
      <p class="font-headline text-headline-md text-heading">${esc(s.emptyText)}</p>
      <p class="font-body text-body-md text-muted-text mt-gutter-xs mb-gutter-md">${esc(s.emptyHint)}</p>
      <button type="button" data-reset-filters class="${btnPrimary} px-gutter-lg py-gutter-sm text-label-lg min-h-[44px]">${esc(s.resetLabel)}</button>
    </div>
  </section>`;
}

function banners(ctx) {
  return `<section class="${container} pb-gutter-md lg:pb-section-lg grid grid-cols-1 lg:grid-cols-2 gap-gutter-md lg:gap-gutter-lg">
    ${C.banners.map((b) => `<article id="${b.id}" class="scroll-mt-header rounded-md lg:rounded-lg ${b.tone} overflow-hidden flex flex-col justify-between border border-card-border">
      <div class="p-gutter-lg lg:p-gutter-xl flex flex-col items-start gap-gutter-sm lg:gap-gutter-md">
        <span class="font-label text-label-sm uppercase text-heading"><span class="lg:hidden">${esc(b.eyebrowMobile)}</span><span class="hidden lg:inline">${esc(b.eyebrow)}</span></span>
        <h2 class="font-headline text-headline-lg-mobile lg:text-headline-lg text-heading text-balance">${esc(b.title)}</h2>
        <p class="font-body text-body-md text-body-text text-pretty max-w-md"><span class="lg:hidden">${esc(b.textMobile)}</span><span class="hidden lg:inline">${esc(b.text)}</span></p>
        <a href="${b.cta.href}" class="${btnPrimary} px-gutter-lg lg:px-gutter-xl py-gutter-sm text-label-lg tap-target">${esc(b.cta.label)}</a>
      </div>
      ${picture(ctx, b.image, { alt: b.imageAlt, aspect: 'w-full aspect-[16/9]', label: b.placeholderLabel, sizes: '(min-width: 1024px) 616px, 100vw' })}
    </article>`).join('')}
  </section>`;
}

function offerSection(ctx) {
  const o = C.offer;
  const code = (pad) => `<span class="inline-flex items-center gap-gutter-xs align-middle">
      <span class="font-mono text-mono-sm bg-surface ${pad} py-gutter-xs rounded-sm border border-card-border text-heading">${esc(ctx.s.discountCode)}</span>
      <button type="button" data-copy-code="${esc(ctx.s.discountCode)}" class="tap-target relative inline-flex items-center gap-1 rounded-full px-gutter-sm py-0.5 font-label text-label-sm text-primary hover:bg-surface-soft transition-colors duration-state-change">
        ${icon('content_copy', 'w-[14px] h-[14px]')}<span data-label>Copy</span><span class="sr-only"> code ${esc(ctx.s.discountCode)}</span>
      </button>
    </span>`;
  return `<section class="${container} pb-gutter-xl lg:pb-section-lg">
    <div class="rounded-md lg:rounded-lg bg-offer-banner text-on-offer-banner border border-card-border p-gutter-lg lg:p-gutter-xl flex flex-col lg:flex-row items-start lg:items-center lg:justify-between gap-gutter-sm lg:gap-gutter-xl">
      <div class="flex flex-col gap-gutter-sm">
        <span class="font-label text-label-sm uppercase text-muted-text">${esc(o.eyebrow)}</span>
        <h2 class="font-headline text-headline-lg-mobile lg:text-headline-lg text-heading text-balance"><span class="lg:hidden">${esc(ctx.fill(o.titleMobile))}</span><span class="hidden lg:inline">${esc(ctx.fill(o.title))}</span></h2>
        <p class="font-body text-body-md lg:text-body-lg text-body-text">
          <span class="lg:hidden">${esc(o.textBeforeMobile)}</span><span class="hidden lg:inline">${esc(o.textBefore)}</span>
          ${code('px-gutter-xs lg:px-gutter-sm')}
          <span class="lg:hidden">${esc(o.textAfterMobile)}</span><span class="hidden lg:inline">${esc(o.textAfter)}</span>
        </p>
      </div>
      <a href="${o.cta.href}" class="${btnPrimary} shrink-0 w-full lg:w-auto px-gutter-lg lg:px-gutter-xl py-gutter-sm lg:py-gutter-md text-label-lg tap-target">${esc(ctx.fill(o.cta.label))}</a>
    </div>
  </section>`;
}

function reviews(ctx) {
  const items = C.reviews.filter(ctx.ok);
  if (!items.length) return '';
  const s = C.reviewsSection;
  return `<section id="reviews" class="pb-gutter-xl lg:pb-section-lg scroll-mt-header">
    <div class="${container}">
      ${sectionHead(s.eyebrow, s.title)}
    </div>
    <div class="review-row flex lg:grid lg:grid-cols-3 gap-gutter-md lg:gap-gutter-lg items-stretch overflow-x-auto lg:overflow-visible snap-x snap-mandatory scroll-px-page-margin max-w-7xl mx-auto px-page-margin md:px-page-margin-desktop pb-gutter-xs" tabindex="0" aria-label="Customer reviews, scroll sideways for more">
      ${items.map((r) => {
        const showVB = r.verifiedBuyer || ctx.showUnverified;
        return `<article class="snap-start shrink-0 w-[85%] sm:w-[60%] lg:w-auto h-full flex flex-col justify-between gap-gutter-sm lg:gap-gutter-md rounded-md bg-product-card border border-card-border p-gutter-md lg:p-gutter-lg"${ctx.mark(r)}>
          <div class="flex flex-col gap-gutter-sm lg:gap-gutter-md">
            <div class="flex items-center gap-gutter-xs text-star-rating" role="img" aria-label="${r.rating} out of 5 stars">${stars(r.rating, 'w-4 h-4 lg:w-[18px] lg:h-[18px]')}</div>
            <p class="font-body text-body-md text-body-text text-pretty">“<span class="lg:hidden">${esc(r.quoteMobile || r.quote)}</span><span class="hidden lg:inline">${esc(r.quote)}</span>”</p>
          </div>
          <header class="flex items-center gap-gutter-sm lg:gap-gutter-md pt-gutter-xs lg:pt-gutter-sm lg:border-t lg:border-card-border">
            <div class="w-9 h-9 lg:w-11 lg:h-11 rounded-full bg-review-avatar text-on-review-avatar flex items-center justify-center font-label text-label-sm lg:text-label-lg shrink-0" aria-hidden="true">${esc(r.initials)}</div>
            <div>
              <h3 class="font-title text-title-md text-heading">${esc(r.name)}</h3>
              <p class="font-body text-body-md text-muted-text">${showVB ? `<span class="lg:hidden">Verified Buyer</span><span class="hidden lg:inline">Verified Buyer · ${esc(r.product)}</span>` : esc(r.product)}</p>
            </div>
          </header>
        </article>`;
      }).join('')}
    </div>
  </section>`;
}

function newsletterForm(ctx) {
  const n = C.footer.newsletter;
  return `<form data-newsletter novalidate>
    <div class="flex flex-col lg:flex-row lg:items-center gap-gutter-sm lg:pt-gutter-xs">
      <label for="newsletter-email" class="sr-only">Email address</label>
      <input id="newsletter-email" name="email" type="email" required autocomplete="email" placeholder="${esc(n.placeholder)}" data-placeholder-mobile="${esc(n.placeholderMobile)}" aria-describedby="newsletter-msg"
        class="flex-1 w-full rounded-full bg-product-card border border-card-border px-gutter-md py-gutter-sm min-h-[44px] font-body text-body-md text-body-text placeholder:text-muted-text focus:border-primary focus:ring-primary aria-[invalid=true]:border-error">
      <button type="submit" class="${btnPrimary} w-full lg:w-auto px-gutter-lg py-gutter-sm text-label-lg tap-target"><span class="lg:hidden">${esc(n.buttonMobile)}</span><span class="hidden lg:inline">${esc(n.button)}</span></button>
    </div>
    <p id="newsletter-msg" data-newsletter-msg class="font-body text-body-md empty:hidden mt-gutter-sm" aria-live="polite"></p>
  </form>`;
}

function footerSection(ctx) {
  const f = C.footer;
  const claim = ctx.ok(f.claim) ? ` <span${ctx.mark(f.claim)}>${esc(f.claim.text)}</span>` : '';
  return `<footer class="bg-surface border-t border-outline">
    <div class="max-w-7xl mx-auto px-page-margin md:px-page-margin-desktop py-gutter-xl lg:py-section-sm flex flex-col lg:grid lg:grid-cols-12 gap-gutter-lg lg:gap-gutter-xl">
      <div class="lg:col-span-4 flex flex-col gap-gutter-xs lg:gap-gutter-sm">
        <span class="font-display text-headline-lg-mobile lg:text-headline-md text-heading">${esc(ctx.s.brand)}</span>
        <p class="font-body text-body-md text-muted-text text-pretty lg:max-w-xs">${esc(f.tagline)}<span class="hidden lg:inline">${claim}</span></p>
      </div>
      ${f.columns.map((col) => `<nav aria-label="${esc(col.title)}" class="hidden lg:flex lg:col-span-2 flex-col gap-gutter-sm">
        <h3 class="font-label text-label-sm uppercase text-heading">${esc(col.title)}</h3>
        ${col.links.map((l) => `<a href="${l.href}" class="font-body text-body-md text-muted-text hover:text-primary transition-colors duration-state-change">${esc(l.label)}</a>`).join('')}
      </nav>`).join('')}
      <div class="lg:col-span-4 flex flex-col gap-gutter-sm">
        <h3 class="hidden lg:block font-label text-label-sm uppercase text-heading">${esc(f.newsletter.title)}</h3>
        <p class="hidden lg:block font-body text-body-md text-muted-text">${esc(f.newsletter.text)}</p>
        ${newsletterForm(ctx)}
      </div>
      <p class="lg:hidden font-label text-label-sm text-muted-text text-center">${esc(ctx.fill(f.copyrightMobile))}</p>
    </div>
    <div class="hidden lg:block border-t border-card-border py-gutter-md px-page-margin-desktop text-center">
      <p class="font-label text-label-sm text-muted-text">${esc(ctx.fill(f.copyright))}</p>
    </div>
  </footer>`;
}

function mobileMenu(ctx, { hasReviews }) {
  const links = C.nav.filter((n) => !n.requiresReviews || hasReviews);
  const care = C.footer.columns.find((c) => c.title === 'Care');
  return `<div id="mobile-menu" data-drawer="menu" class="drawer fixed inset-0 z-50 invisible" aria-hidden="true">
    <div data-drawer-close class="drawer-overlay absolute inset-0 bg-heading/40 opacity-0"></div>
    <div role="dialog" aria-modal="true" aria-label="Menu" class="drawer-panel drawer-left absolute inset-y-0 left-0 w-[min(340px,88vw)] bg-surface flex flex-col">
      <div class="flex items-center justify-between px-page-margin py-gutter-sm border-b border-card-border">
        <span class="font-display text-headline-lg-mobile text-heading">${esc(ctx.s.brand)}</span>
        <button type="button" data-drawer-close aria-label="Close menu" class="inline-flex items-center justify-center w-11 h-11 rounded-full bg-surface-soft text-heading">${icon('close')}</button>
      </div>
      <nav aria-label="Mobile" class="flex-1 overflow-y-auto px-page-margin py-gutter-sm">
        ${links.map((n) => `<a href="${n.href}" data-drawer-link class="flex items-center justify-between min-h-[48px] border-b border-card-border font-title text-title-md text-heading hover:text-primary">${esc(n.label)}${icon('chevron_right', 'w-5 h-5 text-muted-text')}</a>`).join('')}
        ${care ? `<p class="font-label text-label-sm uppercase text-muted-text mt-gutter-lg mb-gutter-xs">${esc(care.title)}</p>
        ${care.links.map((l) => `<a href="${l.href}" class="flex items-center min-h-[44px] font-body text-body-md text-muted-text hover:text-primary">${esc(l.label)}</a>`).join('')}` : ''}
      </nav>
    </div>
  </div>`;
}

function cartDrawer(ctx) {
  return `<div id="cart-drawer" data-drawer="cart" class="drawer fixed inset-0 z-50 invisible" aria-hidden="true">
    <div data-drawer-close class="drawer-overlay absolute inset-0 bg-heading/40 opacity-0"></div>
    <div role="dialog" aria-modal="true" aria-labelledby="cart-title" class="drawer-panel drawer-right absolute inset-y-0 right-0 w-[min(420px,92vw)] bg-surface flex flex-col">
      <div class="flex items-center justify-between px-gutter-lg py-gutter-md border-b border-card-border">
        <h2 id="cart-title" class="font-headline text-headline-md text-heading">Your Cart <span class="font-body text-body-md text-muted-text">(<span data-cart-count>0</span>)</span></h2>
        <button type="button" data-drawer-close aria-label="Close cart" class="inline-flex items-center justify-center w-11 h-11 rounded-full bg-surface-soft text-heading">${icon('close')}</button>
      </div>
      <div data-ship class="px-gutter-lg py-gutter-md bg-surface-soft border-b border-card-border">
        <p data-ship-text class="font-body text-body-md text-heading" aria-live="polite"></p>
        <div class="mt-gutter-sm h-1.5 rounded-full bg-surface overflow-hidden" role="progressbar" aria-label="Progress to free shipping" aria-valuemin="0" aria-valuemax="100" data-ship-bar>
          <div data-ship-fill class="h-full rounded-full bg-primary transition-[width] duration-card-lift ease-card-lift" style="width:0%"></div>
        </div>
      </div>
      <ul data-cart-items class="flex-1 overflow-y-auto px-gutter-lg" aria-label="Items in cart"></ul>
      <div data-cart-empty class="flex-1 flex flex-col items-center justify-center gap-gutter-md px-gutter-lg text-center" hidden>
        ${icon('shopping_bag', 'w-12 h-12 text-lid-accent')}
        <p class="font-headline text-headline-md text-heading">Your cart is empty</p>
        <a href="#collection" data-drawer-link class="${btnPrimary} px-gutter-lg py-gutter-sm text-label-lg min-h-[44px]">Shop the collection</a>
      </div>
      <div data-cart-footer class="px-gutter-lg py-gutter-md border-t border-card-border bg-product-card">
        <div class="flex justify-between items-baseline mb-gutter-xs">
          <span class="font-title text-title-md text-heading">Subtotal</span>
          <span data-cart-subtotal class="font-title text-title-lg text-heading tabular-nums"></span>
        </div>
        <p class="font-body text-body-md text-muted-text mb-gutter-md">Shipping and taxes calculated at checkout.</p>
        <button type="button" disabled aria-disabled="true" class="w-full inline-flex items-center justify-center rounded-full bg-primary/60 text-on-primary px-gutter-lg py-gutter-md min-h-[48px] font-label text-label-lg cursor-not-allowed">Checkout coming soon</button>
      </div>
    </div>
  </div>
  <template id="cart-item-template">
    <li class="flex gap-gutter-md py-gutter-md border-b border-card-border">
      <div data-ci-media class="w-20 shrink-0 aspect-[3/4] rounded-DEFAULT bg-surface-tint overflow-hidden"></div>
      <div class="flex-1 min-w-0">
        <p data-ci-name class="font-title text-title-md text-heading"></p>
        <p data-ci-price class="font-body text-body-md text-muted-text tabular-nums"></p>
        <div class="mt-gutter-sm flex items-center justify-between gap-gutter-sm">
          <div class="inline-flex items-center rounded-full border border-outline">
            <button type="button" data-ci-dec class="w-11 h-11 inline-flex items-center justify-center text-heading">${icon('remove', 'w-4 h-4')}<span class="sr-only">Decrease quantity</span></button>
            <span data-ci-qty class="w-6 text-center font-label text-label-lg tabular-nums" aria-live="polite"></span>
            <button type="button" data-ci-inc class="w-11 h-11 inline-flex items-center justify-center text-heading">${icon('add', 'w-4 h-4')}<span class="sr-only">Increase quantity</span></button>
          </div>
          <button type="button" data-ci-remove class="inline-flex items-center gap-1 min-h-[44px] px-gutter-xs font-label text-label-sm text-muted-text hover:text-error">${icon('delete', 'w-4 h-4')}Remove</button>
        </div>
      </div>
      <p data-ci-line class="font-title text-title-md text-heading tabular-nums"></p>
    </li>
  </template>`;
}

function whatsapp(ctx) {
  const n = String(ctx.s.whatsappNumber || '').replace(/[^0-9]/g, '');
  if (!n) return '';
  return `<a href="https://wa.me/${n}?text=${encodeURIComponent(ctx.s.whatsappMessage)}" target="_blank" rel="noopener" aria-label="Chat with us on WhatsApp"
    class="fixed right-4 bottom-4 lg:right-6 lg:bottom-6 z-30 w-14 h-14 rounded-full bg-[#1F8F4E] text-white flex items-center justify-center shadow-[0_8px_24px_-8px_rgba(31,7,57,0.4)] transition-transform duration-card-lift hover:-translate-y-0.5">
    <svg viewBox="0 0 24 24" class="w-7 h-7" fill="currentColor" aria-hidden="true"><path d="M12 2.2a9.8 9.8 0 0 0-8.4 14.8L2.3 21.7l4.8-1.3A9.8 9.8 0 1 0 12 2.2Zm0 17.9c-1.5 0-3-.4-4.2-1.2l-.3-.2-2.9.8.8-2.8-.2-.3A8.1 8.1 0 1 1 12 20.1Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.6 6.6 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.4.1-.7.3-.2.3-.9.9-.9 2.2s.9 2.5 1 2.7c.1.2 1.8 2.8 4.4 3.9 1.6.7 2.3.8 3.1.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.1-1.2l-.6-.3Z"/></svg>
  </a>`;
}

function headTags(ctx, { title, description, path }) {
  const url = ctx.s.siteUrl.replace(/\/$/, '') + path;
  return `<title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}">
  <link rel="canonical" href="${esc(url)}">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="${esc(ctx.s.brand)}">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:url" content="${esc(url)}">
  <meta property="og:image" content="${esc(ctx.s.siteUrl.replace(/\/$/, ''))}/og-image.jpg">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${esc(title)}">
  <meta name="twitter:description" content="${esc(description)}">
  <script type="application/json" id="site-settings">${JSON.stringify({ currency: ctx.s.currency, locale: ctx.s.locale, freeShippingThreshold: ctx.s.freeShippingThreshold, products: C.products.map(({ id, name, price }) => ({ id, name, price })) }).replace(/</g, '\\u003c')}</script>`;
}

/* ---------- pages ---------- */
export async function render(pagePath, { showUnverified }) {
  const images = await loadImages();
  const ctx = makeCtx(images, showUnverified);
  const hasReviews = C.reviews.some(ctx.ok);

  const slug = pagePath.replace(/^\/?pages\//, '').replace(/\.html$/, '');
  const page = pagePath.startsWith('pages/') || pagePath.startsWith('/pages/') ? C.pages.find((p) => p.slug === slug) : null;

  if (page) {
    const head = headTags(ctx, { title: `${page.title} — ${ctx.s.brand}`, description: page.description, path: `/pages/${page.slug}.html` });
    const body = `<a href="#main" class="skip-link">Skip to content</a>
      ${announcement(ctx)}
      <header class="sticky top-0 z-40 bg-surface/95 backdrop-blur-sm border-b border-card-border">
        <div class="max-w-7xl mx-auto px-page-margin md:px-page-margin-desktop py-gutter-md flex items-center justify-between gap-gutter-md">
          <a href="/" class="inline-flex items-center min-h-[44px] font-label text-label-sm text-body-text hover:text-primary">← Back to shop</a>
          <a href="/" class="font-display text-headline-lg-mobile lg:text-headline-lg text-heading">${esc(ctx.s.brand)}</a>
          <span class="w-[92px]" aria-hidden="true"></span>
        </div>
      </header>
      <main id="main" class="flex-1">
        <section class="bg-gradient-to-b from-hero-from to-hero-to">
          <div class="${container} py-section-sm lg:py-section-lg">
            <span class="inline-flex rounded-full bg-surface-soft border border-card-border px-gutter-md py-gutter-xs font-label text-label-sm uppercase text-muted-text">Customer Care</span>
            <h1 class="mt-gutter-md font-display text-display-lg-mobile lg:text-display-lg text-heading">${esc(page.title)}</h1>
          </div>
        </section>
        <section class="${container} py-section-sm lg:py-section-lg">
          <div class="max-w-prose flex flex-col gap-gutter-md font-body text-body-lg text-body-text">
            ${page.body.map((p) => `<p>${esc(p)}</p>`).join('')}
          </div>
        </section>
      </main>
      ${footerSection(ctx)}
      ${whatsapp(ctx)}`;
    return { head, body };
  }

  const head = headTags(ctx, { title: C.seo.title, description: C.seo.description, path: '/' });
  const body = `<a href="#main" class="skip-link">Skip to content</a>
    ${announcement(ctx)}
    ${header(ctx, { hasReviews })}
    <main id="main" class="flex-1">
      ${hero(ctx)}
      ${trust(ctx)}
      ${categories(ctx)}
      ${collection(ctx)}
      ${banners(ctx)}
      ${offerSection(ctx)}
      ${reviews(ctx)}
    </main>
    ${footerSection(ctx)}
    ${mobileMenu(ctx, { hasReviews })}
    ${cartDrawer(ctx)}
    ${whatsapp(ctx)}
    <div data-toast role="status" aria-live="polite" class="toast fixed left-1/2 bottom-6 z-[60] -translate-x-1/2 rounded-full bg-heading text-on-primary px-gutter-lg py-gutter-sm font-label text-label-lg opacity-0 pointer-events-none"></div>`;
  return { head, body };
}
