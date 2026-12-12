import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Same idea as the customer site: the browser only talks to this dev server,
// which forwards /api and /uploads to the API, so the login cookie is
// first-party and no CORS setup is needed.
const target = process.env.API_PROXY_TARGET ?? 'http://localhost:4000';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5174,
    strictPort: true,
    proxy: { '/api': target, '/uploads': target },
  },
  test: { environment: 'node' },
});
