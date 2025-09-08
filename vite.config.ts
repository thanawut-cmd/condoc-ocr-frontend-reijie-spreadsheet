import path from 'path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  // Load env file based on `mode` in the current working directory.
  const env = loadEnv(mode, process.cwd(), '');
  
  return {
    plugins: [react()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      }
    },
    server: {
      port: 5173,
      host: true,
      headers: {
        // Remove X-Frame-Options to allow iframe embedding
        'X-Frame-Options': '',
        'Content-Security-Policy': `frame-ancestors ${env.VITE_FRAME_ANCESTORS || '*'}`
      }
    },
    build: {
      outDir: 'dist',
      sourcemap: false,
      rollupOptions: {
        output: {
          manualChunks: {
            vendor: ['react', 'react-dom'],
            api: ['axios']
          }
        }
      }
    }
  };
});
