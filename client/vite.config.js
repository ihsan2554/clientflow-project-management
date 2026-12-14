import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
        configure: (proxy) => {
          // When the API server isn't running, return a clear JSON error
          // instead of a bare 500 from the proxy.
          proxy.on('error', (err, _req, res) => {
            if (res && !res.headersSent && res.writeHead) {
              res.writeHead(502, { 'Content-Type': 'application/json' });
            }
            if (res && res.end) {
              res.end(
                JSON.stringify({
                  success: false,
                  message:
                    'Cannot reach the API server on http://localhost:5000. ' +
                    'Start it with:  npm run dev:server  (from the project root)',
                })
              );
            }
            // eslint-disable-next-line no-console
            console.warn(`\n[vite] API proxy error: ${err.code || err.message}. Is the backend running?`);
          });
        },
      },
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          react: ['react', 'react-dom', 'react-router-dom'],
          charts: ['recharts'],
          vendor: ['axios', 'date-fns', 'react-hook-form', 'lucide-react'],
        },
      },
    },
  },
});
