import { defineConfig } from 'vitest/config';
import type { Plugin } from 'vite';
import pkg from './package.json';
import { buildServiceWorker } from './src/pwa/swSource';

/**
 * Emits dist/sw.js with the full precache list (index.html + hashed JS/CSS +
 * icons + manifest), so the game opens offline after the very first load.
 */
function serviceWorkerPlugin(): Plugin {
  return {
    name: 'ether-sw-precache',
    apply: 'build',
    enforce: 'post',
    generateBundle(_options, bundle) {
      const files = Object.keys(bundle).filter((f) => !f.endsWith('.map') && f !== 'sw.js');
      const precache = [
        ...new Set([
          './',
          './index.html',
          ...files.map((f) => `./${f}`),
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
  plugins: [serviceWorkerPlugin()],
  build: {
    target: 'es2022',
    sourcemap: false,
    assetsInlineLimit: 0,
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    testTimeout: 120000,
    hookTimeout: 120000,
  },
});
