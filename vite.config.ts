import path from 'path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Local development: the G-Force backend on :3000 (doc/cindy-site.md C2);
// CINDY_API_PROXY points it at another one. /media is the admin's uploads.
const backend = process.env.CINDY_API_PROXY || 'http://localhost:3000';
export default defineConfig({
  plugins: [react()],
  resolve: { alias: { '@': path.resolve(__dirname, './src') } },
  server: { port: 5176, proxy: { '/api': backend, '/media': backend } },
});
