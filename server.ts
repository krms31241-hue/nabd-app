import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express, { type Request, type Response } from 'express';
import {
  handleAdminOrders,
  handleAudioCatalog,
  handleCheckout,
  handleCreatePayout,
  handleHealth,
  handleListPayouts,
  handleMediaRead,
  handleMediaUpload,
  handlePaymentsConfig,
  handlePaymobWebhook,
  handleReviewOrder,
  handleTransitionPayout,
} from './api/_lib/handlers';
import { applyCorsHeaders } from './api/_lib/cors';
import type { ApiRequest, ApiResponse } from './api/_lib/http';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);

  app.use('/api', (req: Request, res: Response, next) => {
    if (!applyCorsHeaders(req as ApiRequest, res as ApiResponse)) {
      return;
    }
    next();
  });

  // Raw body middleware only for local media upload endpoint; JSON parser for API routes.
  app.post(
    '/api/media/upload',
    express.raw({ type: ['image/*', 'video/*', 'audio/*'], limit: '20mb' }),
    (req: Request, res: Response) => void handleMediaUpload(req as ApiRequest, res as ApiResponse)
  );
  app.get('/api/media/:fileName', (req: Request, res: Response) => {
    void handleMediaRead(req as ApiRequest, res as ApiResponse);
  });

  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (req: Request, res: Response) => {
    void handleHealth(req as ApiRequest, res as ApiResponse);
  });
  app.get('/api/audio/catalog', (req: Request, res: Response) => {
    void handleAudioCatalog(req as ApiRequest, res as ApiResponse);
  });
  app.get('/api/payments/config', (req: Request, res: Response) => {
    void handlePaymentsConfig(req as ApiRequest, res as ApiResponse);
  });
  app.post('/api/payments/checkout', (req: Request, res: Response) => {
    void handleCheckout(req as ApiRequest, res as ApiResponse);
  });
  app.post('/api/payments/review-orders/:referenceCode', (req: Request, res: Response) => {
    void handleReviewOrder(req as ApiRequest, res as ApiResponse);
  });
  app.post('/api/payments/payout', (req: Request, res: Response) => {
    void handleCreatePayout(req as ApiRequest, res as ApiResponse);
  });
  app.get('/api/payments/payouts', (req: Request, res: Response) => {
    void handleListPayouts(req as ApiRequest, res as ApiResponse);
  });
  app.get('/api/payments/admin/orders', (req: Request, res: Response) => {
    void handleAdminOrders(req as ApiRequest, res as ApiResponse);
  });
  app.post('/api/payments/payouts/:referenceCode/transition', (req: Request, res: Response) => {
    void handleTransitionPayout(req as ApiRequest, res as ApiResponse);
  });
  app.post('/api/payments/paymob-webhook', (req: Request, res: Response) => {
    void handlePaymobWebhook(req as ApiRequest, res as ApiResponse);
  });

  if (IS_PROD) {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Nabd server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
