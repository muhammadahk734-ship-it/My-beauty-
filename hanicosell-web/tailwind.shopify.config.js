// Shopify theme build. Starts from the design tokens in tailwind.config.js, with a storefront
// type scale and section spacing, soft shadows and motion.
import base from './tailwind.config.js';

const ext = base.theme.extend;

export default {
  ...base,
  content: [
    '../layout/hanicosell.liquid',
    '../sections/hc-*.liquid',
    '../snippets/hc-*.liquid',
    './src/js/**/*.js',
    './src/shopify/**/*.js',
  ],
  theme: {
    ...base.theme,
    extend: {
      ...ext,
      fontSize: {
        ...ext.fontSize,
        'display-xl': ['52px', { lineHeight: '58px', letterSpacing: '-1.6px', fontWeight: '600' }],
        'display-lg': ['42px', { lineHeight: '50px', letterSpacing: '-1.2px', fontWeight: '600' }],
        'display-lg-mobile': ['30px', { lineHeight: '36px', letterSpacing: '-0.8px', fontWeight: '600' }],
        'headline-lg': ['32px', { lineHeight: '40px', letterSpacing: '-0.9px', fontWeight: '600' }],
        'headline-lg-mobile': ['24px', { lineHeight: '31px', letterSpacing: '-0.6px', fontWeight: '600' }],
        'headline-md': ['22px', { lineHeight: '29px', letterSpacing: '-0.4px', fontWeight: '600' }],
        'title-lg': ['18px', { lineHeight: '24px', letterSpacing: '0px', fontWeight: '700' }],
        'title-md': ['15px', { lineHeight: '22px', letterSpacing: '0px', fontWeight: '700' }],
        'body-lg': ['16px', { lineHeight: '26px', letterSpacing: '0px', fontWeight: '400' }],
        'body-md': ['15px', { lineHeight: '23px', letterSpacing: '0px', fontWeight: '400' }],
        'label-lg': ['14px', { lineHeight: '18px', letterSpacing: '0.3px', fontWeight: '700' }],
        'label-sm': ['12px', { lineHeight: '16px', letterSpacing: '0.6px', fontWeight: '700' }],
        'mono-sm': ['13px', { lineHeight: '16px', letterSpacing: '1px', fontWeight: '500' }],
      },
      spacing: {
        ...ext.spacing,
        'section-sm': '40px',
        'section-lg': '72px',
      },
      boxShadow: {
        soft: '0 1px 2px rgba(31,31,47,0.04), 0 8px 24px -12px rgba(107,91,214,0.18)',
        lift: '0 2px 4px rgba(31,31,47,0.05), 0 24px 48px -20px rgba(107,91,214,0.35)',
        glow: '0 10px 30px -10px rgba(107,91,214,0.55)',
        ring: '0 0 0 4px rgba(107,91,214,0.14)',
      },
      keyframes: {
        rise: { from: { opacity: '0', transform: 'translateY(28px)' }, to: { opacity: '1', transform: 'none' } },
        'zoom-in': { from: { opacity: '0', transform: 'scale(.94)' }, to: { opacity: '1', transform: 'none' } },
        float: { '0%,100%': { transform: 'translate3d(0,0,0)' }, '50%': { transform: 'translate3d(0,-14px,0)' } },
        drift: { '0%,100%': { transform: 'translate3d(0,0,0) scale(1)' }, '50%': { transform: 'translate3d(30px,-20px,0) scale(1.08)' } },
        marquee: { from: { transform: 'translateX(0)' }, to: { transform: 'translateX(-50%)' } },
        shimmer: { '0%': { backgroundPosition: '0% 50%' }, '100%': { backgroundPosition: '200% 50%' } },
        bump: { '0%,100%': { transform: 'scale(1)' }, '40%': { transform: 'scale(1.35)' } },
        twinkle: { '0%,100%': { opacity: '.35', transform: 'scale(.8) rotate(0deg)' }, '50%': { opacity: '1', transform: 'scale(1.1) rotate(20deg)' } },
      },
      animation: {
        rise: 'rise .9s cubic-bezier(.2,.7,0,1) both',
        'zoom-in': 'zoom-in 1.1s cubic-bezier(.2,.7,0,1) both',
        float: 'float 6s ease-in-out infinite',
        drift: 'drift 14s ease-in-out infinite',
        marquee: 'marquee 38s linear infinite',
        shimmer: 'shimmer 8s linear infinite',
        bump: 'bump .45s cubic-bezier(.2,.7,0,1)',
        twinkle: 'twinkle 3.2s ease-in-out infinite',
      },
    },
  },
};
