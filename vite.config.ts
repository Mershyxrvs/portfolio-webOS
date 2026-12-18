import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    // The shell integration tests render the whole OS and can exceed the
    // 5s default when the suite runs in parallel; keep a generous ceiling.
    testTimeout: 15000,
  },
});
