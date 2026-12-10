# Hanicosell home page

One responsive page (desktop, tablet, mobile) built with Vite, Tailwind CSS v3 and vanilla JavaScript.

## Run it

```bash
npm install
npm run dev       # local preview at http://localhost:5173 — shows design-sample content
npm run build     # production build into dist/ — design-sample content removed
npm run preview   # serve the production build at http://localhost:4173
```

Deploy the `dist/` folder to any static host (Netlify, Vercel, Cloudflare Pages, Shopify CDN, etc.).

## Edit content

Everything editable is in **`src/data/content.js`**: settings (currency, free-shipping threshold, discount code,
WhatsApp number), announcement, navigation, hero, trust strip, categories, products, banners, offer, reviews,
footer links and the three footer pages. Save the file and the dev server reloads.

### Verified flags

Items marked `verified: false` are design samples (ratings, review names, "Verified Buyer", certifications,
compare-at prices, the free pouch…). They show in `npm run dev` and are left out of `npm run build`.
Whole sections disappear cleanly when nothing in them is verified (trust strip, reviews + the "Reviews" nav link).
Set `verified: true` only when you can back the claim up. Tip: open `http://localhost:5173/?samples` to outline
every sample item in red.

### Images

1. Put your PNG/JPG files in `assets-src/` (e.g. `hero-serum-cream.png`).
2. Run `npm run images` → creates `src/assets/hero-serum-cream.webp` plus smaller phone sizes.
3. In `content.js`, set the matching `image:` field to the name without extension (e.g. `image: 'hero-serum-cream'`).
4. Optional: `node scripts/make-icons.mjs` to refresh the social share image from the new hero photo.

Any `image: null` renders a labelled placeholder with the right aspect ratio
(hero 4:3, products 3:4, banners 16:9). Set `hoverImage` on a product to show a second photo on hover.

### Newsletter

`src/js/newsletter.js` → `subscribeEmail(email)` is the single function to connect to your email service
(Klaviyo, Mailchimp, Shopify…). Until it returns `{ ok: true }`, the page never says the signup was saved.

### Footer pages

`pages/*.html` are rendered from the `pages` list in `content.js`. To add one, add an entry there and copy
`pages/contact.html` to `pages/<slug>.html`.

## Structure

```
index.html, pages/*.html   HTML shells (content is rendered in at build time)
src/data/content.js        all editable content
src/templates/render.js    builds the page HTML from content.js (runs in Node, not shipped)
src/js/*.js                cart, filters + search, drawers, newsletter, copy-code
src/styles/main.css        Tailwind + a few component styles
tailwind.config.js         design tokens, copied unchanged from the design file
assets-src/  →  src/assets/   original images → optimised WebP
public/                    favicon, touch icon, social image, robots.txt
```
