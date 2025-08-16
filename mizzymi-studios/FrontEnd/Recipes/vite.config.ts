import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@/components': path.resolve(__dirname, './src/components'),
      '@/hooks': path.resolve(__dirname, './src/hooks'),
      '@/types': path.resolve(__dirname, './src/types'),
      '@/constants': path.resolve(__dirname, './src/constants'),
      '@/api': path.resolve(__dirname, './src/api'),
      '@/features': path.resolve(__dirname, './src/features'),
    },
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'https://backendrecipes.reimii.com:30082',
        changeOrigin: true,
        secure: false,
      },
    },
  },
});
