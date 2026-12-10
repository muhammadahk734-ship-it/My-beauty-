/**
 * Hanicosell home page content — edit everything here.
 *
 * VERIFIED FLAGS
 * Anything with `verified: false` is a design sample (ratings, review names, claims, compare-at prices…).
 * It is shown in local preview (`npm run dev`) so you can see the full design,
 * and is removed cleanly from the production build (`npm run build`).
 * Set `verified: true` only once you can back it up (real reviews, real certifications, real prior prices).
 *
 * IMAGES
 * `image: 'name'` means src/assets/name.webp. `image: null` shows a labelled placeholder.
 * To add an image: drop the PNG/JPG into assets-src/, run `npm run images`, then set the name here.
 */

export const settings = {
  brand: 'Hanicosell',
  currency: 'USD', // ISO code, e.g. 'USD', 'PKR'
  locale: 'en-US', // number formatting, e.g. 'en-PK'
  freeShippingThreshold: 75, // in `currency`
  discountCode: 'HANICO15',
  discountPercent: 15,
  whatsappNumber: '', // international format without +, e.g. '923001234567'. Empty = button hidden.
  whatsappMessage: 'Hi Hanicosell! I have a question about a product.',
  siteUrl: 'https://hanicosell.com',
};

export const seo = {
  title: 'Hanicosell — Luxury Botanical Skincare & Beauty',
  description:
    'Hanicosell crafts botanical luxury skincare and beauty essentials: plum-infused serums, velvet moisturizers, lip and eye care for calm, luminous skin.',
  ogImage: 'velvet-plum-peptide-serum', // src/assets/<name>.webp
};

/* `{threshold}` is replaced with the formatted free-shipping amount. */
export const announcement = {
  mobile: { text: 'Free Express Shipping on orders over {threshold}', verified: true },
  desktop: { text: 'Complimentary Velvet Travel Pouch on orders over {threshold} · Free Express Shipping', verified: false }, // free pouch = design sample
};

export const nav = [
  { label: 'Shop All', href: '#collection' },
  { label: 'Categories', href: '#categories' },
  { label: 'Best Sellers', href: '#collection' },
  { label: 'New Arrivals', href: '#new-arrivals' },
  { label: 'Bundle & Save', href: '#essentials' },
  { label: 'Reviews', href: '#reviews', requiresReviews: true },
];

export const header = {
  searchPlaceholder: 'Search serums, lip glaze...',
  ritualCta: { label: 'Build Your Ritual', href: '#essentials' },
};

export const hero = {
  eyebrow: 'Botanical Luxury Rituals',
  titleBefore: 'Rituals for Effortlessly',
  titleItalic: 'Beautiful',
  titleAfter: 'Skin',
  text: 'Cold-pressed plum botanicals, barrier-repair peptides, and silk-textured formulas crafted in small batches for luminous, calm skin every day.',
  textMobile: 'Cold-pressed plum botanicals and barrier-repair peptides crafted for luminous, calm skin every day.',
  primary: { label: 'Shop Bestsellers', href: '#collection' },
  secondary: { label: 'Explore New Arrivals', href: '#new-arrivals' },
  rating: { stars: 5, label: '4.9 out of 5 stars', text: '4.9 average across 2,480+ verified reviews', verified: false },
  image: null, // hero-serum-cream (4:3)
  imageAlt: 'Hanicosell frosted glass serum bottle and plum-lidded cream jar on blush stone',
  placeholderLabel: 'Hero image · serum bottle & cream jar · 4:3',
};

/* All four are design samples, so the strip is hidden in production until at least one is verified. */
export const trust = [
  { icon: 'verified', title: 'Dermatologist Formulated', short: 'Derm Formulated', sub: 'Clinically tested actives', verified: false },
  { icon: 'groups', title: '2,480+ Ritualists', short: '2,480+ Ritualists', sub: '4.9 average star rating', verified: false },
  { icon: 'spa', title: 'Cruelty-Free & Vegan', short: 'Cruelty-Free', sub: '100% botanical extracts', verified: false },
  { icon: 'redeem', title: 'Free Samples + Shipping', short: 'Free Samples', sub: '30-day glow guarantee', verified: false },
];

export const categoriesSection = {
  eyebrow: 'Curated Aisles',
  title: 'Shop by Category',
  link: { label: 'View All Formulas →', href: '#collection' },
};

export const categories = [
  { id: 'serums', name: 'Serums', chip: 'Serums', chipMobile: 'Serums', text: 'Peptide & glow elixirs', icon: 'water_drop' },
  { id: 'moisturizers', name: 'Moisturizers', chip: 'Moisturizers', chipMobile: 'Creams', text: 'Velvet barrier creams', icon: 'flare' },
  { id: 'lip-care', name: 'Lip Care', chip: 'Lip Care', chipMobile: 'Lips', text: 'Tinted peptide balms', icon: 'brush' },
  { id: 'eye-care', name: 'Eye Care', chip: 'Eye Care', chipMobile: 'Eyes', text: 'Brightening contours', icon: 'visibility' },
];

export const collectionSection = {
  eyebrow: 'Most Loved',
  title: 'Signature Collection',
  allChip: 'All Rituals',
  allChipMobile: 'All',
  emptyText: 'No products found',
  emptyHint: 'Try another category or search term.',
  resetLabel: 'Reset filters',
};

/*
 * price / compareAt are numbers in settings.currency.
 * compareAt is a design sample (verified: false) — the discount pill is calculated from it,
 * so both disappear in production until you confirm the product really sold at that price.
 */
export const products = [
  {
    id: 'velvet-plum-peptide-serum',
    category: 'serums',
    name: 'Velvet Plum Peptide Serum',
    shortName: 'Velvet Plum Serum',
    subtitle: 'Plumping Glow Elixir · 30 ml',
    concern: 'Dullness & Fine Lines',
    concernShort: 'Dullness & Glow',
    price: 68,
    compareAt: { value: 80, verified: false },
    rating: { value: 4.9, count: 142, verified: false },
    badge: { text: 'Best Seller', verified: false },
    image: 'velvet-plum-peptide-serum',
    hoverImage: null,
    imageAlt: 'Velvet Plum Peptide Serum in a frosted glass dropper bottle',
  },
  {
    id: 'rose-ceramide-cloud-cream',
    category: 'moisturizers',
    name: 'Rose Ceramide Cloud Cream',
    shortName: 'Rose Cloud Cream',
    subtitle: 'Deep Barrier Moisture · 50 ml',
    concern: 'Dry & Sensitive Barrier',
    concernShort: 'Barrier Repair',
    price: 54,
    compareAt: { value: 64, verified: false },
    rating: { value: 4.8, count: 98, verified: false },
    badge: { text: 'Best Seller', verified: false },
    image: null,
    hoverImage: null,
    imageAlt: 'Rose Ceramide Cloud Cream',
  },
  {
    id: 'silk-berry-peptide-lip-glaze',
    category: 'lip-care',
    name: 'Silk Berry Peptide Lip Glaze',
    shortName: 'Berry Lip Glaze',
    subtitle: 'Cushioning Lip Treatment · 12 ml',
    concern: 'Chapped & Dry Lips',
    concernShort: 'Dry Lips',
    price: 28,
    compareAt: { value: 32, verified: false },
    rating: { value: 5.0, count: 215, verified: false },
    badge: { text: 'New Shade', verified: true },
    image: null,
    hoverImage: null,
    imageAlt: 'Silk Berry Peptide Lip Glaze',
  },
  {
    id: 'midnight-orchid-eye-elixir',
    category: 'eye-care',
    name: 'Midnight Orchid Eye Elixir',
    shortName: 'Orchid Eye Elixir',
    subtitle: 'Depuffing Contour Concentrate · 15 ml',
    concern: 'Dark Circles & Puffiness',
    concernShort: 'Dark Circles',
    price: 62,
    compareAt: { value: 72, verified: false },
    rating: { value: 4.9, count: 84, verified: false },
    badge: { text: 'Clinically Tested', verified: false },
    image: null,
    hoverImage: null,
    imageAlt: 'Midnight Orchid Eye Elixir',
  },
];

export const banners = [
  {
    id: 'new-arrivals',
    tone: 'bg-new-arrivals text-on-new-arrivals',
    eyebrow: 'Just Landed',
    eyebrowMobile: 'Just Landed',
    title: 'New Arrivals',
    text: 'Discover our limited-edition botanical plum infusions formulated for autumn radiance.',
    textMobile: 'Limited-edition botanical plum infusions for autumn radiance.',
    cta: { label: 'Shop New Arrivals', href: '#collection' },
    image: null, // banner-new-arrivals (16:9)
    imageAlt: 'Hanicosell New Arrivals skincare bottles',
    placeholderLabel: 'New Arrivals image · 16:9',
  },
  {
    id: 'essentials',
    tone: 'bg-beauty-essentials text-on-beauty-essentials',
    eyebrow: 'Daily Curated Set',
    eyebrowMobile: 'Curated Set',
    title: 'Beauty Essentials',
    text: 'Three effortless steps—cleanse, serum, and seal—designed to work in quiet harmony.',
    textMobile: 'Three effortless daily steps designed to work in harmony.',
    cta: { label: 'Explore Essentials', href: '#collection' },
    image: null, // banner-beauty-essentials (16:9)
    imageAlt: 'Hanicosell Beauty Essentials flat lay',
    placeholderLabel: 'Beauty Essentials image · 16:9',
  },
];

/* `{code}` and `{percent}` are filled from settings. */
export const offer = {
  eyebrow: 'Welcome Privilege',
  title: 'Enjoy {percent}% Off Your First Ritual',
  titleMobile: '{percent}% Off Your First Ritual',
  textBefore: 'Apply code',
  textAfter: 'at checkout on any full-size formula.',
  textBeforeMobile: 'Use code',
  textAfterMobile: 'at checkout.',
  cta: { label: 'Claim {percent}% Off', href: '#collection' },
};

/* All design samples. The reviews section (and the "Reviews" nav link) is hidden in production until one is verified. */
export const reviewsSection = { eyebrow: 'Community Notes', title: 'Loved by Our Ritualists' };
export const reviews = [
  {
    name: 'Elena Rostova',
    initials: 'ER',
    rating: 5,
    product: 'Serum',
    quote: 'The Velvet Plum Peptide Serum feels like liquid silk. Within two weeks my skin barrier felt calmer and noticeably more luminous.',
    quoteMobile: 'The Velvet Plum Peptide Serum feels like liquid silk. My skin barrier felt calmer within two weeks.',
    verifiedBuyer: false, // shows the "Verified Buyer" label only when true
    verified: false,
  },
  {
    name: 'Sora Lindqvist',
    initials: 'SL',
    rating: 5,
    product: 'Cloud Cream',
    quote: 'I replaced three heavy creams with the Rose Ceramide Cloud Cream. Zero stickiness, gorgeous plum-lidded jar on my vanity.',
    verifiedBuyer: false,
    verified: false,
  },
  {
    name: 'Maya Chen',
    initials: 'MC',
    rating: 5,
    product: 'Lip Glaze',
    quote: 'Silk Berry Peptide Lip Glaze gives the prettiest sheer rose tint and actually heals dry lips overnight.',
    verifiedBuyer: false,
    verified: false,
  },
];

export const footer = {
  tagline: 'Botanical luxury skincare crafted for calm, luminous skin.',
  claim: { text: 'Dermatologist tested and cruelty-free.', verified: false },
  columns: [
    {
      title: 'Shop',
      links: [
        { label: 'Best Sellers', href: '/#collection' },
        { label: 'New Arrivals', href: '/#new-arrivals' },
        { label: 'Essentials', href: '/#essentials' },
      ],
    },
    {
      title: 'Care',
      links: [
        { label: 'Shipping & Returns', href: '/pages/shipping-returns.html' },
        { label: 'Ingredient Glossary', href: '/pages/ingredient-glossary.html' },
        { label: 'Contact Concierge', href: '/pages/contact.html' },
      ],
    },
  ],
  newsletter: {
    title: 'Private Invitations',
    text: 'Early access to small-batch launches and seasonal rituals.',
    placeholder: 'Enter your email',
    placeholderMobile: 'Enter your email for early access',
    button: 'Join',
    buttonMobile: 'Join Private List',
  },
  copyright: '© {year} Hanicosell Beauty House. All rights reserved.',
  copyrightMobile: '© {year} Hanicosell Beauty House',
};

/* Placeholder pages for the footer "Care" links. Replace `body` with your real policy text. */
export const pages = [
  {
    slug: 'shipping-returns',
    title: 'Shipping & Returns',
    description: 'Shipping and returns information for Hanicosell orders.',
    body: ['Placeholder — add your shipping times, costs and return policy here.'],
  },
  {
    slug: 'ingredient-glossary',
    title: 'Ingredient Glossary',
    description: 'The botanicals and actives inside Hanicosell formulas.',
    body: ['Placeholder — list your key ingredients and what each one does.'],
  },
  {
    slug: 'contact',
    title: 'Contact Concierge',
    description: 'Get in touch with the Hanicosell concierge team.',
    body: ['Placeholder — add your email address, WhatsApp number and opening hours.'],
  },
];
