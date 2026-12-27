import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import path from 'node:path';
import fs from 'node:fs';
import { config, UPLOADS_DIR, DIST_DIR } from './config.js';
import { getDb } from './db.js';
import { seedDatabase } from './seed.js';
import { getAiStatus } from './ai.js';
import authRoutes from './routes/auth.js';
import complaintRoutes from './routes/complaints.js';
import aiRoutes from './routes/ai.js';
import analyticsRoutes from './routes/analytics.js';
import notificationRoutes from './routes/notifications.js';

// Initialize DB and idempotently seed realistic India-wide dataset on first boot
getDb();
const seedResult = seedDatabase();

const app = express();

app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      if (config.corsOrigins.includes(origin) || origin.startsWith('http://localhost:') || origin.startsWith('http://127.0.0.1:')) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    credentials: true,
  })
);

app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));
app.use(cookieParser());

// Serve uploaded complaint images securely
app.use(
  '/uploads',
  express.static(UPLOADS_DIR, {
    maxAge: '7d',
    dotfiles: 'deny',
  })
);

// Health check
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'CivicSense AI API',
    ai: getAiStatus(),
    timestamp: new Date().toISOString(),
  });
});

// Mount API routes
app.use('/api/auth', authRoutes);
app.use('/api/complaints', complaintRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/notifications', notificationRoutes);

// Return 404 JSON for unknown API routes
app.use('/api/*', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

// Serve built React frontend in production (or when dist/ exists)
if (fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(DIST_DIR, 'index.html'));
  });
}

// Global error handler
app.use((err, _req, res, _next) => {
  console.error('[CivicSense API Error]', err);
  res.status(err.status || 500).json({
    error: err.message || 'An unexpected server error occurred.',
  });
});

app.listen(config.port, () => {
  const ai = getAiStatus();
  console.log(`\n  CivicSense AI Server listening on http://localhost:${config.port}`);
  console.log(`  Database : ${config.dbPath} (${seedResult.seeded ? `seeded ${seedResult.complaints} records` : `${seedResult.complaints} existing records`})`);
  console.log(`  AI Engine: ${ai.modeLabel} (${ai.model})\n`);
});
