import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const apiBaseUrl = env.API_BASE_URL || env.VITE_API_BASE_URL || 'http://127.0.0.1:8000';

  return {
    plugins: [react()],
    server: {
      host: env.HOST || '127.0.0.1',
      port: Number(env.PORT || '5173'),
      strictPort: true,
      // Preserve the UI Host header so Django can verify the browser's origin.
      proxy: { '/api/': { target: apiBaseUrl, changeOrigin: false } },
    },
  };
});
