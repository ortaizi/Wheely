import { defineConfig } from 'vitest/config';
import { resolve } from 'path';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./tests/setup.ts'],
    include: [
      'tests/**/*.{test,spec}.{js,mjs,cjs,ts,mts,cts,jsx,tsx}'
    ],
    exclude: [
      'node_modules',
      'dist',
      '.next',
      'tests/e2e/**/*'
    ],
    timeout: 10000,
    testTimeout: 10000,
    hookTimeout: 10000,
    teardownTimeout: 10000,
    // Allow tests to run even if they fail (for TDD approach)
    passWithNoTests: true,
    reporter: ['verbose']
  },
  resolve: {
    alias: {
      '@': resolve(__dirname, './'),
      '@/app': resolve(__dirname, './app'),
      '@/lib': resolve(__dirname, './lib'),
      '@/components': resolve(__dirname, './components'),
      '@/tests': resolve(__dirname, './tests')
    }
  },
  define: {
    'process.env.NODE_ENV': '"test"'
  }
});