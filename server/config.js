import dotenv from 'dotenv';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const ROOT_DIR = path.resolve(__dirname, '..');

export const DATA_DIR = path.join(ROOT_DIR, 'data');
export const UPLOADS_DIR = path.join(ROOT_DIR, 'uploads');
export const DIST_DIR = path.join(ROOT_DIR, 'dist');

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

// Persist a stable dev secret inside data/.session_secret if env var is omitted
// so restarting the server in local dev doesn't invalidate active sessions.
function loadSessionSecret() {
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16) {
    return process.env.SESSION_SECRET;
  }
  const secretFile = path.join(DATA_DIR, '.session_secret');
  if (fs.existsSync(secretFile)) {
    return fs.readFileSync(secretFile, 'utf8').trim();
  }
  const generated = crypto.randomBytes(48).toString('hex');
  try {
    fs.writeFileSync(secretFile, generated, { mode: 0o600 });
  } catch {
    // fallback to in-memory secret if filesystem is read-only
  }
  return generated;
}

export const config = {
  port: Number(process.env.PORT || 5000),
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd: process.env.NODE_ENV === 'production',
  dbPath: process.env.DATABASE_PATH || path.join(DATA_DIR, 'civicsense.db'),
  sessionSecret: loadSessionSecret(),
  sessionTtlMs: 7 * 24 * 60 * 60 * 1000, // 7 days
  cookieName: 'civicsense_session',
  geminiApiKey: (process.env.GEMINI_API_KEY || '').trim(),
  geminiModel: (process.env.GEMINI_MODEL || 'gemini-2.0-flash').trim(),
  corsOrigins: (process.env.CORS_ORIGINS || 'http://localhost:5173,http://127.0.0.1:5173')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
  maxUploadSizeBytes: 5 * 1024 * 1024, // 5 MB per image
  maxUploadsPerComplaint: 4,
};

export const CATEGORIES = [
  'Roads & Potholes',
  'Water Supply',
  'Sanitation & Waste',
  'Street Lighting',
  'Drainage & Flooding',
  'Traffic & Signals',
  'Electricity & Power',
  'Public Safety',
  'Parks & Public Spaces',
  'Noise & Pollution',
];

export const PRIORITIES = ['Critical', 'High', 'Medium', 'Low'];

export const STATUSES = [
  'Submitted',
  'Under Review',
  'Assigned',
  'In Progress',
  'Resolved',
  'Rejected',
];

export const CATEGORY_TO_DEPT_CODE = {
  'Roads & Potholes': 'PWD',
  'Water Supply': 'WSB',
  'Sanitation & Waste': 'SWM',
  'Street Lighting': 'ELE',
  'Drainage & Flooding': 'SWD',
  'Traffic & Signals': 'TRF',
  'Electricity & Power': 'ELE',
  'Public Safety': 'SAF',
  'Parks & Public Spaces': 'PRK',
  'Noise & Pollution': 'ENV',
};
