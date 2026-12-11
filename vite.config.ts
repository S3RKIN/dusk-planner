import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    // PWA: маніфест (іконка, назва, кольори) + service worker, що кешує сам застосунок.
    VitePWA({
      registerType: 'autoUpdate',
      // кешуємо також шрифти й картинки — щоб застосунок повністю відкривався офлайн
      workbox: { globPatterns: ['**/*.{js,css,html,svg,png,ico,woff,woff2}'], navigateFallback: '/index.html' },
      includeAssets: ['icon.svg'],
      manifest: {
        name: 'Dusk Planner',
        short_name: 'Dusk',
        lang: 'uk',
        start_url: '/',
        display: 'standalone',
        background_color: '#12112a',
        theme_color: '#12112a',
        icons: [
          { src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
        ],
      },
    }),
  ],
  test: { environment: 'node' },
});
