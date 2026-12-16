import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const backendProxyTarget =
    env.VITE_BACKEND_PROXY_TARGET?.trim() ||
    env.BACKEND_URL?.trim() ||
    'http://localhost:8000';

  const proxyConfig = {
    '/api': {
      target: backendProxyTarget,
      changeOrigin: true,
    },
    '/webhooks': {
      target: backendProxyTarget,
      changeOrigin: true,
    },
    '/uploads': {
      target: backendProxyTarget,
      changeOrigin: true,
    },
    '/health': {
      target: backendProxyTarget,
      changeOrigin: true,
    },
  };

  return {
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        injectRegister: false,
        includeAssets: ['icon.svg', 'apple-touch-icon.png', 'pwa-192x192.png', 'pwa-512x512.png'],
        manifest: {
          id: '/',
          name: 'SakhiFlow — Women SHG Coordinator',
          short_name: 'SakhiFlow',
          description:
            'Voice-first Agentic AI Coordinator for women’s SHGs: FairPrice Guard, Mid-Order Rescue, Day-2 QA, and Voice Quorum Payouts.',
          theme_color: '#1E3A5F',
          background_color: '#F7F6F2',
          display: 'standalone',
          start_url: '/',
          scope: '/',
          icons: [
            {
              src: '/pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2}'],
          maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
          navigateFallbackDenylist: [/^\/api\//, /^\/webhooks\//, /^\/uploads\//, /^\/health$/],
          runtimeCaching: [
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'gstatic-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
          ],
        },
        devOptions: {
          enabled: true,
          type: 'module',
        },
      }),
    ],
    server: {
      port: 3000,
      host: '0.0.0.0',
      proxy: proxyConfig,
    },
    preview: {
      port: 3000,
      host: '0.0.0.0',
      proxy: proxyConfig,
    },
    build: {
      assetsInlineLimit: 0,
    },
  };
});
