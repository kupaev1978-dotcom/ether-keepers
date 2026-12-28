import { defineConfig } from 'vitest/config';

// base: './' keeps every asset path relative, so the build works both at the
// domain root and in a GitHub Pages project subfolder (https://user.github.io/repo/).
export default defineConfig({
  base: './',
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
