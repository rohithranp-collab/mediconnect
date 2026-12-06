import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { processHealthcareChat } from './api/healthcare-chat.js';
import { processNearbyFacilities } from './api/nearby-facilities.js';
import { processAppointmentsRequest } from './api/appointments.js';
import { processAdminVerificationsRequest } from './api/admin-verifications.js';
import { processConversationsRequest } from './api/conversations.js';

async function readRawBody(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  return Buffer.concat(chunks).toString('utf8');
}

function sendNodeJson(res, status, payload) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(payload));
}

function mediconnectApiDevPlugin() {
  return {
    name: 'mediconnect-api-dev-middleware',
    configureServer(server) {
      const serverEnv = loadEnv(server.config.mode, process.cwd(), '');
      const mergedEnv = { ...process.env, ...serverEnv };

      server.middlewares.use('/api/healthcare-chat', async (req, res, next) => {
        if (req.method !== 'GET' && req.method !== 'POST') return next();
        let body = {};
        if (req.method === 'POST') {
          const raw = await readRawBody(req);
          if (raw) {
            try {
              body = JSON.parse(raw);
            } catch {
              return sendNodeJson(res, 400, { error: 'Invalid JSON request body.' });
            }
          }
        }
        const result = await processHealthcareChat({
          method: req.method,
          body,
          ip: req.socket?.remoteAddress || '127.0.0.1',
          env: mergedEnv,
        });
        return sendNodeJson(res, result.status, result.payload);
      });

      server.middlewares.use('/api/nearby-facilities', async (req, res, next) => {
        if (req.method !== 'GET') return next();
        const parsedUrl = new URL(req.url || '', 'http://localhost');
        const query = Object.fromEntries(parsedUrl.searchParams.entries());
        const result = await processNearbyFacilities({ method: 'GET', query });
        return sendNodeJson(res, result.status, result.payload);
      });

      server.middlewares.use('/api/appointments', async (req, res, next) => {
        if (!['GET', 'POST', 'PATCH'].includes(req.method)) return next();
        const raw = req.method === 'GET' ? '' : await readRawBody(req);
        const result = await processAppointmentsRequest({
          method: req.method,
          headers: req.headers,
          body: raw,
          ip: req.socket?.remoteAddress || '127.0.0.1',
          env: mergedEnv,
        });
        return sendNodeJson(res, result.status, result.payload);
      });

      server.middlewares.use('/api/admin-verifications', async (req, res, next) => {
        if (!['GET', 'POST'].includes(req.method)) return next();
        const raw = req.method === 'GET' ? '' : await readRawBody(req);
        const result = await processAdminVerificationsRequest({
          method: req.method,
          headers: req.headers,
          body: raw,
          ip: req.socket?.remoteAddress || '127.0.0.1',
          env: mergedEnv,
        });
        return sendNodeJson(res, result.status, result.payload);
      });

      server.middlewares.use('/api/conversations', async (req, res, next) => {
        if (!['GET', 'POST', 'DELETE'].includes(req.method)) return next();
        const parsedUrl = new URL(req.url || '', 'http://localhost');
        const query = Object.fromEntries(parsedUrl.searchParams.entries());
        const raw = req.method === 'POST' ? await readRawBody(req) : '';
        const result = await processConversationsRequest({
          method: req.method,
          headers: req.headers,
          query,
          body: raw,
          ip: req.socket?.remoteAddress || '127.0.0.1',
          env: mergedEnv,
        });
        return sendNodeJson(res, result.status, result.payload);
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), mediconnectApiDevPlugin()],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'react-vendor': ['react', 'react-dom', 'react-router-dom'],
          supabase: ['@supabase/supabase-js'],
          leaflet: ['leaflet'],
          icons: ['lucide-react'],
        },
      },
    },
  },
});
