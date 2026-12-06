import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { seedCatalogIfNeeded } from './server/catalogSeed.ts';
import { getWritableDir, initializeDatabase } from './server/db.ts';
import { adminRouter } from './server/routes/admin.ts';
import { authRouter } from './server/routes/auth.ts';
import { deliveryRouter } from './server/routes/delivery.ts';
import { shopRouter } from './server/routes/shop.ts';

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

async function startServer() {
  initializeDatabase();
  seedCatalogIfNeeded();

  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '5mb' }));
  app.use(express.urlencoded({ extended: true }));

  // Serve uploaded product images
  const uploadsDir = getWritableDir(
    path.resolve(process.cwd(), 'public', 'uploads'),
    '/tmp/edappadi-uploads'
  );
  app.use('/uploads', express.static(uploadsDir));

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, app: 'EDAPPADI EXPRESS' });
  });

  // Direct verified download for complete Capacitor Android project ZIP
  const androidZipPath = path.resolve(
    process.cwd(),
    'exports',
    'edappadi-express-android-capacitor.zip'
  );

  app.get('/api/download/android-project/info', (_req, res) => {
    try {
      const stat = fs.statSync(androidZipPath);
      res.json({
        available: true,
        filename: 'edappadi-express-android-capacitor.zip',
        sizeBytes: stat.size,
        sizeLabel: `${(stat.size / (1024 * 1024)).toFixed(1)} MB`,
      });
    } catch {
      res.status(404).json({ available: false });
    }
  });

  app.get('/api/download/android-project', (_req, res) => {
    try {
      const stat = fs.statSync(androidZipPath);
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader(
        'Content-Disposition',
        'attachment; filename="edappadi-express-android-capacitor.zip"'
      );
      res.setHeader('Content-Length', String(stat.size));
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      const stream = fs.createReadStream(androidZipPath);
      stream.on('error', () => {
        if (!res.headersSent) {
          res.status(500).json({ error: 'Unable to read Android project archive.' });
        }
      });
      stream.pipe(res);
    } catch {
      res.status(404).json({ error: 'Android project archive is not generated yet.' });
    }
  });

  // API Routes
  app.use('/api/auth', authRouter);
  app.use('/api/shop', shopRouter);
  app.use('/api/admin', adminRouter);
  app.use('/api/delivery', deliveryRouter);

  // Unknown API route handler
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[EDAPPADI EXPRESS] Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('[EDAPPADI EXPRESS] Failed to start server:', err);
  process.exit(1);
});
