import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig(() => {
  const devHmrEnabled = process.env.NODE_ENV !== 'production' && process.env.DISABLE_HMR !== 'true';
  return {
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: [
          'favicon.ico',
          'favicon.png',
          'apple-touch-icon.png',
          'icon.svg',
          'pwa-192x192.png',
          'pwa-512x512.png',
          'pwa-maskable-512x512.png',
          'pwa-badge-96x96.png',
        ],
        manifest: {
          id: '/',
          name: 'BaanPakKru',
          short_name: 'BaanPakKru',
          description: 'BaanPakKru (บ้านพักครู) ระบบบริหารจัดการโรงเรียนและลดภาระงานเอกสารคุณครู ทั้งเช็คชื่อ บันทึกคะแนน จัดตารางสอน และแจ้งเตือนผู้ปกครอง',
          theme_color: '#1e40af',
          background_color: '#ffffff',
          display: 'standalone',
          start_url: '/?source=pwa',
          scope: '/',
          orientation: 'portrait-primary',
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
          cleanupOutdatedCaches: true,
          clientsClaim: true,
          skipWaiting: true,
          importScripts: ['/push-sw.js'],
          navigateFallbackDenylist: [
            /^\/api\//,
            /^\/manifest\.webmanifest$/,
            /^\/assets\//,
            /\.(?:js|mjs|css|map|png|jpg|jpeg|svg|ico|webp|woff2?)$/i,
          ],
          maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
          globPatterns: ['**/*.{css,html,ico,svg,woff,woff2}', 'pwa-*.png', 'apple-touch-icon.png', 'favicon.png'],
          runtimeCaching: [
            {
              urlPattern: /\/assets\/.*\.(?:js|mjs)$/,
              handler: 'CacheFirst',
              options: {
                cacheName: 'app-code-cache',
                expiration: {
                  maxEntries: 160,
                  maxAgeSeconds: 60 * 60 * 24 * 90,
                },
                cacheableResponse: {
                  statuses: [200],
                },
              },
            },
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
          enabled: process.env.ENABLE_DEV_PWA === 'true' && devHmrEnabled,
          type: 'module',
        },
      }),
    ],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname || '.', '.'),
      },
    },
    server: {
      host: '0.0.0.0',
      port: 3000,
      allowedHosts: true as const,
      hmr: devHmrEnabled,
      watch: devHmrEnabled ? {} : null,
    },
    build: {
      chunkSizeWarningLimit: 1200,
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('/src/data/')) return 'data-catalogs';
            if (!id.includes('node_modules')) return undefined;
            if (id.includes('/react-dom/') || id.includes('/react/') || id.includes('/scheduler/')) return 'vendor-react';
            if (id.includes('/three/')) return 'vendor-three';
            if (id.includes('/xlsx/')) return 'vendor-xlsx';
            if (id.includes('/recharts/') || id.includes('/d3-')) return 'vendor-charts';
            if (id.includes('/d3/')) return 'vendor-charts';
            if (id.includes('/@supabase/')) return 'vendor-supabase';
            if (id.includes('/firebase/')) return 'vendor-firebase';
            if (id.includes('/lucide-react/')) return 'vendor-icons';
            if (id.includes('/motion/') || id.includes('/framer-motion/')) return 'vendor-motion';
            if (id.includes('/zod/') || id.includes('/dompurify/')) return 'vendor-validation';
            return undefined;
          },
        },
      },
    },
    preview: {
      host: '0.0.0.0',
      port: 3000,
      allowedHosts: true as const,
    },
  };
});
