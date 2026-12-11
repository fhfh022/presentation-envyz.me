// @ts-check
import { defineConfig } from 'astro/config';
import path from 'path';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  vite: {
    plugins: [tailwindcss()],
    resolve: {
      alias: [
        { find: '@/components/common', replacement: path.resolve('./src/envyz/components/common') },
        { find: '@/components/feature', replacement: path.resolve('./src/envyz/components/feature') },
        { find: '@/components/layouts', replacement: path.resolve('./src/envyz/components/layouts') },
        { find: '@/components/ui', replacement: path.resolve('./src/envyz/components/ui') },
        { find: '@/i18n', replacement: path.resolve('./src/envyz/i18n') },
        { find: '@/lib', replacement: path.resolve('./src/envyz/lib') },
        { find: '@/store', replacement: path.resolve('./src/envyz/store') },
        { find: '@/types', replacement: path.resolve('./src/envyz/types') },
        { find: '@/styles', replacement: path.resolve('./src/envyz/styles') },
        { find: '@/envyz', replacement: path.resolve('./src/envyz') },
        { find: '@', replacement: path.resolve('./src') },
      ],
    },
  },
  integrations: [react()],
  devToolbar: { enabled: false },
  server: { host: true },
});
