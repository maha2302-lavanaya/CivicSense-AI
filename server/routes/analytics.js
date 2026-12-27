import express from 'express';
import { getDb } from '../db.js';
import { requireAuth, requireRole } from '../auth.js';
import { computeAnalytics } from '../analytics.js';
import { getAiStatus } from '../ai.js';

const router = express.Router();

// Public aggregated analytics dashboard — STRICTLY zero citizen PII
router.get('/public', (req, res) => {
  const db = getDb();
  const filters = {
    state: req.query.state,
    city: req.query.city,
    category: req.query.category,
    status: req.query.status,
    priority: req.query.priority,
    days: req.query.days,
  };
  const data = computeAnalytics(db, filters, { includePiiFreeRecent: true });
  const states = db.prepare('SELECT DISTINCT state FROM complaints ORDER BY state ASC').all().map((r) => r.state);
  const cities = db
    .prepare('SELECT DISTINCT city, state FROM complaints ORDER BY city ASC')
    .all();

  res.json({
    ...data,
    filtersAvailable: { states, cities },
    aiStatus: getAiStatus(),
    privacyNotice: 'Aggregated civic statistics only. Personal citizen identifiers are never exposed.',
  });
});

// Admin full analytics dashboard
router.get('/admin', requireAuth, requireRole('admin'), (req, res) => {
  const db = getDb();
  const filters = {
    state: req.query.state,
    city: req.query.city,
    category: req.query.category,
    status: req.query.status,
    priority: req.query.priority,
    days: req.query.days,
  };
  const data = computeAnalytics(db, filters, { includePiiFreeRecent: false });
  const states = db.prepare('SELECT DISTINCT state FROM complaints ORDER BY state ASC').all().map((r) => r.state);
  const cities = db
    .prepare('SELECT DISTINCT city, state FROM complaints ORDER BY city ASC')
    .all();

  const citizenCount = db.prepare("SELECT COUNT(*) AS count FROM users WHERE role = 'citizen'").get().count;
  const unreadNotifs = db.prepare('SELECT COUNT(*) AS count FROM notifications WHERE user_id = ? AND is_read = 0').get(req.user.id).count;

  res.json({
    ...data,
    meta: {
      registeredCitizens: Number(citizenCount),
      unreadNotifications: Number(unreadNotifs),
    },
    filtersAvailable: { states, cities },
    aiStatus: getAiStatus(),
  });
});

// Citizen personal summary KPIs
router.get('/citizen', requireAuth, (req, res) => {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT
        COUNT(*) AS total,
        SUM(CASE WHEN status = 'Resolved' THEN 1 ELSE 0 END) AS resolved,
        SUM(CASE WHEN status IN ('Submitted', 'Under Review') THEN 1 ELSE 0 END) AS pending,
        SUM(CASE WHEN status IN ('Assigned', 'In Progress') THEN 1 ELSE 0 END) AS inProgress,
        SUM(CASE WHEN priority = 'Critical' AND status != 'Resolved' THEN 1 ELSE 0 END) AS criticalOpen
       FROM complaints
       WHERE citizen_id = ?`
    )
    .get(req.user.id);

  const byCategory = db
    .prepare(
      `SELECT category, COUNT(*) AS count
       FROM complaints WHERE citizen_id = ?
       GROUP BY category ORDER BY count DESC`
    )
    .all(req.user.id);

  res.json({
    kpis: {
      total: Number(row?.total || 0),
      resolved: Number(row?.resolved || 0),
      pending: Number(row?.pending || 0),
      inProgress: Number(row?.inProgress || 0),
      criticalOpen: Number(row?.criticalOpen || 0),
      resolutionRate: row?.total ? Math.round((Number(row.resolved || 0) / Number(row.total)) * 100) : 0,
    },
    byCategory,
    aiStatus: getAiStatus(),
  });
});

// Municipal departments directory
router.get('/departments', (_req, res) => {
  const db = getDb();
  const departments = db
    .prepare('SELECT id, code, name, description, sla_hours AS slaHours, contact_email AS contactEmail FROM departments ORDER BY name ASC')
    .all();
  res.json({ departments });
});

export default router;
