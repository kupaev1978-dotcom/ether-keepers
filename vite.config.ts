import { defineConfig } from 'vitest/config';
import { readFileSync } from 'node:fs';
import pkg from './package.json';
import { buildServiceWorker } from './src/pwa/swSource';

interface EmitAssetContext {
  emitFile(file: { type: 'asset'; fileName: string; source: string }): string;
}

/**
 * Emits dist/sw.js with the full precache list (index.html + hashed JS/CSS +
 * icons + manifest), so the game opens offline after the very first load.
 */
function serviceWorkerPlugin() {
  return {
    name: 'ether-sw-precache',
    apply: 'build' as const,
    enforce: 'post' as const,
    generateBundle(this: EmitAssetContext, _options: unknown, bundle: Record<string, unknown>): void {
      const roadmap = readFileSync(new URL('./ROADMAP.md', import.meta.url), 'utf8');
      this.emitFile({ type: 'asset', fileName: 'ROADMAP.md', source: roadmap });
      const files = Object.keys(bundle).filter((f) => !f.endsWith('.map') && f !== 'sw.js');
      const precache = [
        ...new Set([
          './',
          './index.html',
          ...files.map((f) => `./${f}`),
          './ROADMAP.md',
          './manifest.webmanifest',
          './favicon.png',
          './apple-touch-icon.png',
        ]),
      ];
      this.emitFile({
        type: 'asset',
        fileName: 'sw.js',
        source: buildServiceWorker(`v${pkg.version}`, precache),
      });
    },
  };
}

// base: './' keeps every asset path relative, so the build works both at the
// domain root and in a GitHub Pages project subfolder (https://user.github.io/repo/).
export default defineConfig({
  base: './',
  // Разрешает только forwarding-домен Manus для визуального smoke-теста;
  // GitHub Pages и production-сборка от этого не меняются.
  server: {
    allowedHosts: ['.manus.computer'],
  },
  plugins: [serviceWorkerPlugin()],
  build: {
    target: 'es2022',
    sourcemap: false,
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      output: {
        manualChunks(id: string): string | undefined {
          if (id.includes('/node_modules/pixi.js/')) return 'pixi-vendor';
          if (id.includes('/node_modules/')) return 'vendor';
          if (id.includes('/src/data/levels.json')) return 'levels-early';
          if (id.includes('/src/data/island12-13.json')) return 'levels-island12-13';
          if (id.includes('/src/data/island14-16.json')) return 'levels-island14-16';
          if (id.includes('/src/data/island17-19.json')) return 'levels-island17-19';
          if (id.includes('/src/data/island20-22.json')) return 'levels-island20-22';
          if (id.includes('/src/core/')) return 'game-systems';
          if (id.includes('/src/render/')) return 'game-render';
          if (id.includes('/src/ui/')) return 'game-ui';
          return undefined;
        },
      },
    },
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    testTimeout: 120000,
    hookTimeout: 120000,
  },
});
