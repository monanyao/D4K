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
      input: 'dev.html', // source template; scripts/postbuild.mjs turns the build into the portable index.html
      output: { format: 'iife', codeSplitting: false },
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['src/test-setup.ts'],
  },
});
