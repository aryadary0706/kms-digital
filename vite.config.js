import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

const escapeRegExp = (str) => str.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  if (!env.VITE_BASE_URL) {
    throw new Error('VITE_BASE_URL belum diset di file .env');
  }
  // Origin API diambil dari .env saat build. Dipakai sebagai RegExp (bukan closure)
  // karena urlPattern diserialisasi ke service worker dan tidak membawa variabel Node.
  const apiOrigin = escapeRegExp(new URL(env.VITE_BASE_URL).origin);
  const publicApiPattern = new RegExp(
    `^${apiOrigin}/api/(artikel|kategori|desa|posyandu)`
  );
  const privateApiPattern = new RegExp(
    `^${apiOrigin}/api/(anak|pengukuran|laporan|orang-tua|post|comment|profile)`
  );

  return {
  plugins: [
    react({
      include: /\.(jsx|js|tsx|ts)$/,
      babel: {
        plugins: [['babel-plugin-react-compiler', { target: '19' }]],
      },
    }),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      includeAssets: ['favicon.ico', 'logo-kota-cimahi.jpeg','invisible-logo-kota-cimahi.png'],
      manifest: {
        name: 'KMS Digital - Cibabat',
        short_name: 'KMS Digital',
        description:
          'Kartu Menuju Sehat Digital untuk Posyandu - pantau pertumbuhan balita, forum tanya jawab, dan laporan kesehatan',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'portrait',
        theme_color: '#FDFDFD',
        background_color: '#f9f9fb',
        lang: 'id',
        categories: ['health', 'medical', 'education'],
        icons: [
          {
            src: 'logo-kota-cimahi.jpeg',
            sizes: '192x192',
            type: 'image/jpeg',
            purpose: 'any',
          },
          {
            src: 'logo-kota-cimahi.jpeg',
            sizes: '512x512',
            type: 'image/jpeg',
            purpose: 'any',
          },
          {
            src: 'logo-kota-cimahi.jpeg',
            sizes: '512x512',
            type: 'image/jpeg',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2}'],
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: true,
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api\//],
        runtimeCaching: [
          {
            urlPattern: publicApiPattern,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'api-public-cache',
              networkTimeoutSeconds: 8,
              expiration: { maxEntries: 60, maxAgeSeconds: 60 * 60 * 24 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          {
            urlPattern: privateApiPattern,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'api-private-cache',
              networkTimeoutSeconds: 8,
              expiration: { maxEntries: 100, maxAgeSeconds: 60 * 30 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          {
            urlPattern: ({ request }) => request.destination === 'image',
            handler: 'CacheFirst',
            options: {
              cacheName: 'image-cache',
              expiration: { maxEntries: 100, maxAgeSeconds: 60 * 60 * 24 * 30 },
            },
          },
          {
            urlPattern: /^https:\/\/fonts\.(googleapis|gstatic)\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts-cache',
              expiration: { maxEntries: 30, maxAgeSeconds: 60 * 60 * 24 * 365 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
      devOptions: {
        enabled: false,
      },
    }),
  ],
  esbuild: {
    loader: 'jsx',
    include: /\.(jsx|js|tsx|ts)$/,
    exclude: [],
  },
  optimizeDeps: {
    esbuildOptions: {
      loader: { '.js': 'jsx' },
    },
  },
  server: {
    port: 3000,
    open: true,
  },
  build: {
    outDir: 'build',
    sourcemap: 'hidden',
  },
  resolve: {
    extensions: ['.mjs', '.js', '.jsx', '.ts', '.tsx', '.json'],
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/setupTests.ts'],
    css: false,
  },
  };
});
