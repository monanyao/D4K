import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// Portable build: relative base, single classic (IIFE) bundle, no code splitting.
// scripts/postbuild.mjs inlines JS/CSS into one self-contained dist/index.html.
export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    target: 'es2019',
    modulePreload: false,
    cssCodeSplit: false,
    assetsInlineLimit: 100_000_000,
    rollupOptions: {
      output: { format: 'iife', codeSplitting: false },
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['src/test-setup.ts'],
  },
});
