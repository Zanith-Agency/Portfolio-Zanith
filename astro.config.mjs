// @ts-check
import { defineConfig } from 'astro/config';

import vercel from '@astrojs/vercel';

// https://astro.build/config
export default defineConfig({
  // adresse du site : sert aux liens de partage, au sitemap et aux URL canoniques
  site: 'https://zanith.be',
  adapter: vercel()
});