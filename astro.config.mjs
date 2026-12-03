import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import netlify from '@astrojs/netlify';
import tailwindcss from '@tailwindcss/vite';

// https://astro.build/config
export default defineConfig({
  site: 'https://algarvianroots.com',
  output: 'static',
  // Images are always resized at build time with sharp and published as /_astro/ files.
  // Netlify Image CDN is off on purpose: its URLs embed the original Firebase file
  // (`/.netlify/images?url=<original>`), which would expose full-size photos.
  adapter: process.env.NETLIFY ? netlify({ imageCDN: false }) : undefined,

  integrations: [
    sitemap({
      i18n: {
        defaultLocale: 'en',
        locales: { en: 'en-US', pt: 'pt-PT', de: 'de-DE' },
      },
      changefreq: 'weekly',
      priority: 0.7,
      lastmod: new Date(),
    }),
  ],

  i18n: {
    defaultLocale: 'en',
    locales: ['en', 'pt', 'de'],
    routing: { prefixDefaultLocale: false },
  },

  // CMS images live in Firebase Storage; let Astro optimise them (AVIF/WebP + srcset).
  image: {
    domains: ['firebasestorage.googleapis.com'],
  },

  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },

  build: { format: 'directory' },

  vite: {
    plugins: [tailwindcss()],
  },
});
