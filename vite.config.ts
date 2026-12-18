import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  base: process.env.VITE_BASE_PATH || './',
  plugins: [react(), tailwindcss()],
  server: { proxy: { '/api': 'http://localhost:3001', '/ws/midi': { target: 'ws://localhost:3001', ws: true } } },
});
