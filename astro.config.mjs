import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import netlify from '@astrojs/netlify';
import tailwindcss from '@tailwindcss/vite';

// https://astro.build/config
export default defineConfig({
  site: 'https://algarvianroots.com',
  output: 'static',
  // On Netlify (NETLIFY=true) images are served by Netlify Image CDN; locally
  // they are optimised at build time with sharp so `astro preview` works.
  adapter: process.env.NETLIFY ? netlify() : undefined,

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
