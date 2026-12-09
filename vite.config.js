import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';
import insightsHandler from './api/insights.js';

function edupulseApiPlugin(mode) {
  // Load server-only env vars (.env / .env.local) without exposing them to client bundles
  const env = loadEnv(mode, process.cwd(), '');
  if (env.GEMINI_API_KEY && !process.env.GEMINI_API_KEY) {
    process.env.GEMINI_API_KEY = env.GEMINI_API_KEY;
  }
  if (env.GEMINI_MODEL && !process.env.GEMINI_MODEL) {
    process.env.GEMINI_MODEL = env.GEMINI_MODEL;
  }
  if (env.UPSTASH_REDIS_REST_URL && !process.env.UPSTASH_REDIS_REST_URL) {
    process.env.UPSTASH_REDIS_REST_URL = env.UPSTASH_REDIS_REST_URL;
  }
  if (env.UPSTASH_REDIS_REST_TOKEN && !process.env.UPSTASH_REDIS_REST_TOKEN) {
    process.env.UPSTASH_REDIS_REST_TOKEN = env.UPSTASH_REDIS_REST_TOKEN;
  }

  const attachMiddleware = (middlewares) => {
    middlewares.use('/api/insights', async (req, res, next) => {
      try {
        await insightsHandler(req, res);
      } catch (err) {
        next(err);
      }
    });
  };

  return {
    name: 'edupulse-api-middleware',
    configureServer(server) {
      attachMiddleware(server.middlewares);
    },
    configurePreviewServer(server) {
      attachMiddleware(server.middlewares);
    },
  };
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  plugins: [react(), edupulseApiPlugin(mode)],
}));
