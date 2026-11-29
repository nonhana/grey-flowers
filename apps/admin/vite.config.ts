import { readFileSync } from 'node:fs';
import path from 'node:path';

import babel from '@rolldown/plugin-babel';
import tailwindcss from '@tailwindcss/vite';
import { tanstackRouter } from '@tanstack/router-plugin/vite';
import react, { reactCompilerPreset } from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

import { flattenJsxAttrWhitespace } from './vite/flatten-jsx-attr-whitespace.ts';

const JSX_FILE_RE = /\.[jt]sx$/;
const LEADING_SLASH_RE = /^\//;
// 仅预缓存拉丁与等宽核心字体；noto-sans-sc 约 100+ unicode-range 分片走运行时 CacheFirst
const CORE_FONT_RE = /^assets\/(?:noto-sans-latin|jetbrains-mono-latin)-.+\.woff2$/;

const PWA_ICONS = new Set([
  'favicon.ico',
  'pwa-64x64.png',
  'pwa-192x192.png',
  'pwa-512x512.png',
  'maskable-icon-512x512.png',
  'apple-touch-icon-180x180.png',
]);

const envPath = path.join(process.cwd(), '../../');

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, envPath, '');

  const enableLocalApi = env.ENABLE_LOCAL_API === 'true';

  const adminPort = Number.parseInt(env.ADMIN_PORT);
  const apiPort = Number.parseInt(env.API_PORT);
  const mainPort = Number.parseInt(env.MAIN_PORT);

  const apiOrigin =
    enableLocalApi || mode !== 'production'
      ? `http://localhost:${apiPort}`
      : 'https://api.caelum.moe';

  const mainOrigin = mode === 'production' ? 'https://caelum.moe' : `http://localhost:${mainPort}`;

  return {
    define: {
      'import.meta.env.VITE_API_ORIGIN': JSON.stringify(apiOrigin),
      'import.meta.env.VITE_MAIN_ORIGIN': JSON.stringify(mainOrigin),
    },
    plugins: [
      tanstackRouter({
        target: 'react',
        autoCodeSplitting: true,
        routeFileIgnorePattern: 'router\\.ts$',
      }),
      react(),
      tailwindcss(),
      babel({
        include: JSX_FILE_RE,
        plugins: [flattenJsxAttrWhitespace()],
      }),
      babel({
        presets: [reactCompilerPreset()],
      }),
      VitePWA({
        registerType: 'prompt',
        pwaAssets: {
          config: true,
          integration: {
            publicDir: path.join(import.meta.dirname, 'pwa-source'),
          },
        },
        manifest: {
          name: 'Grey Flowers Admin',
          short_name: 'Grey Admin',
          description: 'Grey Flowers 个人创作书桌与内容工作台',
          lang: 'zh-CN',
          display: 'standalone',
          start_url: '/',
          scope: '/',
          theme_color: '#F5FCF9',
          background_color: '#F5FCF9',
        },
        workbox: {
          navigateFallback: '/index.html',
          globPatterns: ['**/*.{js,css,html}', '**/*.{woff2,png,ico}'],
          manifestTransforms: [
            (manifestEntries) => {
              const html = readFileSync(
                path.join(import.meta.dirname, 'dist', 'index.html'),
                'utf8',
              );
              const closure = Array.from(html.matchAll(/\/assets\/[^"'>]+\.(?:js|css)/g), (m) =>
                m[0].replace(LEADING_SLASH_RE, ''),
              );
              const keep = new Set(['index.html', ...closure]);
              const seen = new Set<string>();
              const manifest = manifestEntries.filter((entry) => {
                if (seen.has(entry.url)) return false;
                seen.add(entry.url);
                if (keep.has(entry.url) || PWA_ICONS.has(entry.url)) return true;
                if (entry.url.startsWith('assets/workbox-window.') && entry.url.endsWith('.js'))
                  return true;
                return CORE_FONT_RE.test(entry.url);
              });
              return { manifest };
            },
          ],
          runtimeCaching: [
            {
              urlPattern: ({ url, request }) =>
                url.origin === self.location.origin &&
                request.destination === 'script' &&
                url.pathname.startsWith('/assets/'),
              handler: 'CacheFirst',
              options: {
                cacheName: 'grey-flowers-lazy-js',
                expiration: {
                  maxEntries: 80,
                  maxAgeSeconds: 60 * 60 * 24 * 30,
                },
                cacheableResponse: { statuses: [0, 200] },
              },
            },
            {
              urlPattern: ({ url, request }) =>
                url.origin === self.location.origin &&
                (request.destination === 'font' || url.pathname.endsWith('.woff2')) &&
                url.pathname.startsWith('/assets/'),
              handler: 'CacheFirst',
              options: {
                cacheName: 'grey-flowers-fonts',
                expiration: {
                  maxEntries: 160,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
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
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, './src'),
      },
    },
    server: {
      port: adminPort,
    },
    build: {
      chunkSizeWarningLimit: 1024,
    },
  };
});
