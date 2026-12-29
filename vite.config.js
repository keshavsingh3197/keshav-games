import { defineConfig } from 'vite';
import { resolve } from 'node:path';

export default defineConfig({
  server: {
    port: 5178,
    host: '127.0.0.1',
    strictPort: true
  },
  build: {
    target: 'esnext',
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        hakoneDrift: resolve(__dirname, 'play/hakone-drift/index.html')
      }
    }
  }
});
