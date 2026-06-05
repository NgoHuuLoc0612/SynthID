import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [sveltekit()],
  worker: {
    format: 'es'
  },
  optimizeDeps: {
    exclude: ['echarts']
  },
  server: {
    port: 5173,
    host: true
  }
});
