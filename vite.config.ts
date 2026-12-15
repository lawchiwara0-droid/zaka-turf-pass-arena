import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {build, defineConfig, Plugin} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';

interface OfflineBundlePayload {
  js: string;
  css: string;
}

async function compileOffline3dBundle(rootDir: string): Promise<OfflineBundlePayload> {
  const result = await build({
    configFile: false,
    root: rootDir,
    publicDir: false,
    logLevel: 'silent',
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(rootDir, '.'),
      },
    },
    build: {
      write: false,
      emptyOutDir: false,
      minify: 'esbuild',
      cssCodeSplit: false,
      assetsInlineLimit: 4 * 1024 * 1024,
      rollupOptions: {
        input: path.resolve(rootDir, 'src/offlineEntry.tsx'),
        output: {
          format: 'iife',
          name: 'ZakaOfflineApp',
          inlineDynamicImports: true,
          entryFileNames: 'offline.js',
          assetFileNames: 'offline.[ext]',
        },
      },
    },
  });

  const outputs = Array.isArray(result) ? result : [result];
  let js = '';
  const cssParts: string[] = [];

  for (const out of outputs) {
    if (!('output' in out)) continue;
    for (const item of out.output) {
      if (item.type === 'chunk' && item.isEntry) {
        js = item.code;
      } else if (item.type === 'asset' && item.fileName.endsWith('.css')) {
        cssParts.push(typeof item.source === 'string' ? item.source : item.source.toString());
      }
    }
  }

  return {
    js,
    css: cssParts.join('\n'),
  };
}

function zakaOfflineBundlePlugin(rootDir: string): Plugin {
  let cachedBundle: OfflineBundlePayload | null = null;
  let inflight: Promise<OfflineBundlePayload> | null = null;

  const getBundle = async (): Promise<OfflineBundlePayload> => {
    if (cachedBundle) return cachedBundle;
    if (!inflight) {
      inflight = compileOffline3dBundle(rootDir)
        .then((bundle) => {
          cachedBundle = bundle;
          return bundle;
        })
        .finally(() => {
          inflight = null;
        });
    }
    return inflight;
  };

  return {
    name: 'zaka-offline-3d-bundle',
    configureServer(server) {
      server.watcher.on('change', () => {
        cachedBundle = null;
      });
      server.middlewares.use(async (req, res, next) => {
        const cleanUrl = (req.url || '').split('?')[0];
        if (!cleanUrl.endsWith('/offline-3d-bundle.json')) {
          return next();
        }
        try {
          const payload = await getBundle();
          res.statusCode = 200;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.setHeader('Cache-Control', 'no-store');
          res.end(JSON.stringify(payload));
        } catch (err) {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(JSON.stringify({error: String(err)}));
        }
      });
    },
    async closeBundle(error?: Error) {
      if (error) return;
      const distDir = path.resolve(rootDir, 'dist');
      if (!fs.existsSync(distDir)) return;
      const payload = await compileOffline3dBundle(rootDir);
      fs.writeFileSync(
        path.join(distDir, 'offline-3d-bundle.json'),
        JSON.stringify(payload),
        'utf-8'
      );
    },
  };
}

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: [
          'icon.svg',
          'apple-touch-icon.png',
          'pwa-192x192.png',
          'pwa-512x512.png',
          'pwa-maskable-512x512.png',
          'questions.json',
        ],
        manifest: {
          id: '/',
          name: 'Zaka Turf & Pass Arena',
          short_name: 'Zaka Turf',
          description:
            'Offline-first GTA-inspired open-world learning & street-smarts game for Zaka District.',
          theme_color: '#0B0E14',
          background_color: '#0B0E14',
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
          globPatterns: ['**/*.{js,css,html,ico,png,svg,jpg,jpeg,json,woff,woff2}'],
          globIgnores: ['**/offline-3d-bundle.json'],
          maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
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
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
      zakaOfflineBundlePlugin(__dirname),
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
