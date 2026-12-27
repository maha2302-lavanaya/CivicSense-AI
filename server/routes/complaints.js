import express from 'express';
import multer from 'multer';
import path from 'node:path';
import crypto from 'node:crypto';
import { z } from 'zod';
import { getDb, generateTicketCode } from '../db.js';
import { requireAuth, requireRole } from '../auth.js';
import {
  config,
  UPLOADS_DIR,
  CATEGORIES,
  PRIORITIES,
  STATUSES,
  CATEGORY_TO_DEPT_CODE,
} from '../config.js';
import { analyzeComplaint, detectDuplicates } from '../ai.js';

const router = express.Router();

const ALLOWED_MIME = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const safeExt = ['.jpg', '.jpeg', '.png', '.webp', '.gif'].includes(ext) ? ext : '.png';
    cb(null, `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${safeExt}`);
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: config.maxUploadSizeBytes,
    files: config.maxUploadsPerComplaint,
  },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_MIME.has(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only JPG, PNG, WebP, or GIF image files are allowed.'));
    }
  },
});

const createComplaintSchema = z.object({
  title: z.string().trim().min(5, 'Title must be at least 5 characters').max(160),
  description: z.string().trim().min(15, 'Description must be at least 15 characters').max(2500),
  category: z.string().trim().optional().or(z.literal('')),
  state: z.string().trim().min(2, 'State is required').max(60),
  city: z.string().trim().min(2, 'City is required').max(60),
  locality: z.string().trim().max(100).optional().or(z.literal('')),
  address: z.string().trim().max(240).optional().or(z.literal('')),
  pincode: z.string().trim().max(12).optional().or(z.literal('')),
  latitude: z.union([z.string(), z.number()]).optional(),
  longitude: z.union([z.string(), z.number()]).optional(),
  duplicateOfId: z.union([z.string(), z.number()]).optional(),
  duplicateScore: z.union([z.string(), z.number()]).optional(),
});

const updateComplaintSchema = z.object({
  status: z.enum(STATUSES).optional(),
  priority: z.enum(PRIORITIES).optional(),
  departmentId: z.union([z.number(), z.string(), z.null()]).optional(),
  assignedOfficer: z.string().trim().max(80).optional().or(z.literal('')),
  resolutionNote: z.string().trim().max(1000).optional().or(z.literal('')),
  comment: z.string().trim().max(1000).optional().or(z.literal('')),
});

function formatComplaintRow(row, images = [], includeCitizenPii = false) {
  let priorityFactors = [];
  let aiAnalysis = null;
  try {
    priorityFactors = row.ai_priority_factors ? JSON.parse(row.ai_priority_factors) : [];
  } catch {
    priorityFactors = [];
  }
  try {
    aiAnalysis = row.ai_analysis_json ? JSON.parse(row.ai_analysis_json) : null;
  } catch {
    aiAnalysis = null;
  }

  return {
    id: row.id,
    ticketCode: row.ticket_code,
    title: row.title,
    description: row.description,
    category: row.category,
    aiSuggestedCategory: row.ai_suggested_category,
    priority: row.priority,
    aiPriorityScore: row.ai_priority_score,
    aiPriorityFactors: priorityFactors,
    aiSummary: row.ai_summary,
    aiAnalysis,
    aiProvider: row.ai_provider,
    aiModeLabel: row.ai_provider === 'gemini' ? 'Gemini AI' : 'Rule-Based Fallback',
    status: row.status,
    state: row.state,
    city: row.city,
    locality: row.locality,
    address: row.address,
    pincode: row.pincode,
    latitude: row.latitude,
    longitude: row.longitude,
    departmentId: row.department_id,
    departmentName: row.department_name || null,
    departmentCode: row.department_code || null,
    assignedOfficer: row.assigned_officer || null,
    resolutionNote: row.resolution_note || null,
    duplicateOfId: row.duplicate_of_id || null,
    duplicateScore: row.duplicate_score || null,
    duplicateTicketCode: row.duplicate_ticket_code || null,
    upvotes: row.upvotes || 0,
    images,
    imageCount: images.length || Number(row.image_count || 0),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    resolvedAt: row.resolved_at,
    ...(includeCitizenPii
      ? {
          citizen: {
            id: row.citizen_id,
            fullName: row.citizen_name,
            email: row.citizen_email,
            phone: row.citizen_phone,
          },
        }
      : {}),
  };
}

// List complaints (RBAC: citizens see ONLY their own complaints; admins see all with full filters)
router.get('/', requireAuth, (req, res) => {
  const db = getDb();
  const {
    search = '',
    state = '',
    city = '',
    category = '',
    status = '',
    priority = '',
    departmentId = '',
    sort = 'newest',
    limit = '50',
    offset = '0',
  } = req.query;

  const where = [];
  const params = [];

  if (req.user.role !== 'admin') {
    where.push('c.citizen_id = ?');
    params.push(req.user.id);
  }

  if (search && String(search).trim()) {
    const q = `%${String(search).trim().toLowerCase()}%`;
    where.push(
      '(LOWER(c.ticket_code) LIKE ? OR LOWER(c.title) LIKE ? OR LOWER(c.description) LIKE ? OR LOWER(c.city) LIKE ? OR LOWER(COALESCE(c.locality, "")) LIKE ?)'
    );
    params.push(q, q, q, q, q);
  }

  if (state && state !== 'All') {
    where.push('c.state = ?');
    params.push(String(state));
  }
  if (city && city !== 'All') {
    where.push('c.city = ?');
    params.push(String(city));
  }
  if (category && category !== 'All') {
    where.push('c.category = ?');
    params.push(String(category));
  }
  if (status && status !== 'All') {
    where.push('c.status = ?');
    params.push(String(status));
  }
  if (priority && priority !== 'All') {
    where.push('c.priority = ?');
    params.push(String(priority));
  }
  if (departmentId && departmentId !== 'All') {
    where.push('c.department_id = ?');
    params.push(Number(departmentId));
  }

  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

  const orderBy =
    sort === 'oldest'
      ? 'c.created_at ASC'
      : sort === 'priority'
      ? 'c.ai_priority_score DESC, c.created_at DESC'
      : sort === 'updated'
      ? 'c.updated_at DESC'
      : 'c.created_at DESC';

  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 50));
  const safeOffset = Math.max(0, Number(offset) || 0);

  const countRow = db
    .prepare(`SELECT COUNT(*) AS total FROM complaints c ${whereSql}`)
    .get(...params);

  const rows = db
    .prepare(
      `
      SELECT
        c.*,
        d.name AS department_name,
        d.code AS department_code,
        u.full_name AS citizen_name,
        u.email AS citizen_email,
        u.phone AS citizen_phone,
        dup.ticket_code AS duplicate_ticket_code,
        (SELECT COUNT(*) FROM complaint_images ci WHERE ci.complaint_id = c.id) AS image_count
      FROM complaints c
      LEFT JOIN departments d ON d.id = c.department_id
      LEFT JOIN users u ON u.id = c.citizen_id
      LEFT JOIN complaints dup ON dup.id = c.duplicate_of_id
      ${whereSql}
      ORDER BY ${orderBy}
      LIMIT ? OFFSET ?
    `
    )
    .all(...params, safeLimit, safeOffset);

  const ids = rows.map((r) => r.id);
  const imagesByComplaint = new Map();
  if (ids.length > 0) {
    const placeholders = ids.map(() => '?').join(',');
    const imgRows = db
      .prepare(`SELECT * FROM complaint_images WHERE complaint_id IN (${placeholders}) ORDER BY id ASC`)
      .all(...ids);
    for (const img of imgRows) {
      if (!imagesByComplaint.has(img.complaint_id)) imagesByComplaint.set(img.complaint_id, []);
      imagesByComplaint.get(img.complaint_id).push({
        id: img.id,
        url: img.url,
        originalName: img.original_name,
        mimeType: img.mime_type,
        fileSize: img.file_size,
      });
    }
  }

  res.json({
    total: Number(countRow?.total || 0),
    items: rows.map((r) =>
      formatComplaintRow(r, imagesByComplaint.get(r.id) || [], req.user.role === 'admin')
    ),
  });
});

// Get single complaint detail + timeline + potential duplicates
router.get('/:id', requireAuth, (req, res) => {
  const db = getDb();
  const idParam = req.params.id;
  const isTicket = String(idParam).toUpperCase().startsWith('CS-');

  const row = db
    .prepare(
      `
      SELECT
        c.*,
        d.name AS department_name,
        d.code AS department_code,
        u.full_name AS citizen_name,
        u.email AS citizen_email,
        u.phone AS citizen_phone,
        dup.ticket_code AS duplicate_ticket_code
      FROM complaints c
      LEFT JOIN departments d ON d.id = c.department_id
      LEFT JOIN users u ON u.id = c.citizen_id
      LEFT JOIN complaints dup ON dup.id = c.duplicate_of_id
      WHERE ${isTicket ? 'c.ticket_code = ?' : 'c.id = ?'}
    `
    )
    .get(isTicket ? String(idParam).toUpperCase() : Number(idParam));

  if (!row) {
    return res.status(404).json({ error: 'Complaint not found.' });
  }

  if (req.user.role !== 'admin' && row.citizen_id !== req.user.id) {
    return res.status(403).json({ error: 'You can only view your own complaints.' });
  }

  const images = db
    .prepare('SELECT id, url, original_name AS originalName, mime_type AS mimeType, file_size AS fileSize FROM complaint_images WHERE complaint_id = ? ORDER BY id ASC')
    .all(row.id);

  const updates = db
    .prepare(
      `SELECT id, actor_role AS actorRole, actor_name AS actorName, status_from AS statusFrom,
              status_to AS statusTo, message, created_at AS createdAt
       FROM complaint_updates
       WHERE complaint_id = ?
       ORDER BY created_at ASC, id ASC`
    )
    .all(row.id);

  const potentialDuplicates = detectDuplicates(
    db,
    {
      title: row.title,
      description: row.description,
      category: row.category,
      city: row.city,
      state: row.state,
      locality: row.locality,
      latitude: row.latitude,
      longitude: row.longitude,
    },
    row.id
  );

  res.json({
    complaint: formatComplaintRow(row, images, req.user.role === 'admin' || req.user.id === row.citizen_id),
    updates,
    potentialDuplicates: potentialDuplicates.matches,
  });
});

// Create complaint (supports multipart/form-data with image uploads OR JSON)
router.post('/', requireAuth, (req, res) => {
  upload.array('images', config.maxUploadsPerComplaint)(req, res, async (uploadErr) => {
    if (uploadErr) {
      return res.status(400).json({ error: uploadErr.message || 'Image upload failed.' });
    }

    try {
      const parsed = createComplaintSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid complaint data.' });
      }

      const data = parsed.data;
      const db = getDb();

      // Run AI classification, explainable priority scoring, and summarization
      const aiAnalysis = await analyzeComplaint({
        title: data.title,
        description: data.description,
        category: data.category || '',
        city: data.city,
        state: data.state,
        locality: data.locality || '',
      });

      const finalCategory =
        data.category && CATEGORIES.includes(data.category)
          ? data.category
          : aiAnalysis.suggestedCategory;

      const deptCode = CATEGORY_TO_DEPT_CODE[finalCategory] || 'PWD';
      const dept = db.prepare('SELECT id, name FROM departments WHERE code = ?').get(deptCode);

      const lat = data.latitude !== undefined && data.latitude !== '' ? Number(data.latitude) : null;
      const lng = data.longitude !== undefined && data.longitude !== '' ? Number(data.longitude) : null;

      // Check duplicates automatically
      const dupCheck = detectDuplicates(db, {
        title: data.title,
        description: data.description,
        category: finalCategory,
        city: data.city,
        state: data.state,
        locality: data.locality || '',
        latitude: Number.isFinite(lat) ? lat : null,
        longitude: Number.isFinite(lng) ? lng : null,
      });

      let duplicateOfId = null;
      let duplicateScore = null;
      if (data.duplicateOfId) {
        const ref = db.prepare('SELECT id FROM complaints WHERE id = ?').get(Number(data.duplicateOfId));
        if (ref) {
          duplicateOfId = ref.id;
          duplicateScore = Number(data.duplicateScore) || dupCheck.matches[0]?.similarity || 70;
        }
      } else if (dupCheck.matches[0]?.similarity >= 78) {
        duplicateOfId = dupCheck.matches[0].id;
        duplicateScore = dupCheck.matches[0].similarity;
      }

      const ticketCode = generateTicketCode(db);
      const nowIso = new Date().toISOString();

      const insertRes = db
        .prepare(
          `INSERT INTO complaints (
            ticket_code, citizen_id, title, description, category, ai_suggested_category,
            priority, ai_priority_score, ai_priority_factors, ai_summary, ai_analysis_json, ai_provider,
            status, state, city, locality, address, pincode, latitude, longitude,
            department_id, duplicate_of_id, duplicate_score, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Submitted', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          ticketCode,
          req.user.id,
          data.title,
          data.description,
          finalCategory,
          aiAnalysis.suggestedCategory,
          aiAnalysis.priority,
          aiAnalysis.priorityScore,
          JSON.stringify(aiAnalysis.priorityFactors),
          aiAnalysis.summary,
          JSON.stringify(aiAnalysis),
          aiAnalysis.aiMeta.provider,
          data.state,
          data.city,
          data.locality || null,
          data.address || null,
          data.pincode || null,
          Number.isFinite(lat) ? lat : null,
          Number.isFinite(lng) ? lng : null,
          dept?.id || null,
          duplicateOfId,
          duplicateScore,
          nowIso,
          nowIso
        );

      const complaintId = Number(insertRes.lastInsertRowid);

      // Save uploaded images
      const files = req.files || [];
      const savedImages = [];
      const insertImg = db.prepare(`
        INSERT INTO complaint_images (complaint_id, file_name, original_name, mime_type, file_size, url)
        VALUES (?, ?, ?, ?, ?, ?)
      `);
      for (const f of files) {
        const url = `/uploads/${f.filename}`;
        const r = insertImg.run(complaintId, f.filename, f.originalname, f.mimetype, f.size, url);
        savedImages.push({
          id: Number(r.lastInsertRowid),
          url,
          originalName: f.originalname,
          mimeType: f.mimetype,
          fileSize: f.size,
        });
      }

      // Timeline entry
      db.prepare(
        `INSERT INTO complaint_updates (complaint_id, actor_id, actor_role, actor_name, status_from, status_to, message, is_public, created_at)
         VALUES (?, ?, ?, ?, NULL, 'Submitted', ?, 1, ?)`
      ).run(
        complaintId,
        req.user.id,
        req.user.role,
        req.user.fullName,
        `Report submitted by citizen and triaged via ${aiAnalysis.aiMeta.modeLabel} as ${aiAnalysis.priority} priority (${aiAnalysis.priorityScore}/100). Auto-routed to ${dept?.name || 'Municipal Desk'}.`,
        nowIso
      );

      // Citizen confirmation notification
      db.prepare(
        `INSERT INTO notifications (user_id, complaint_id, ticket_code, title, message, type, is_read, created_at)
         VALUES (?, ?, ?, ?, ?, 'submitted', 0, ?)`
      ).run(
        req.user.id,
        complaintId,
        ticketCode,
        `Complaint ${ticketCode} received`,
        `Categorized under ${finalCategory} (${aiAnalysis.priority} priority) and queued for ${dept?.name || 'review'}.`,
        nowIso
      );

      const row = db
        .prepare(
          `SELECT c.*, d.name AS department_name, d.code AS department_code,
                  u.full_name AS citizen_name, u.email AS citizen_email, u.phone AS citizen_phone,
                  dup.ticket_code AS duplicate_ticket_code
           FROM complaints c
           LEFT JOIN departments d ON d.id = c.department_id
           LEFT JOIN users u ON u.id = c.citizen_id
           LEFT JOIN complaints dup ON dup.id = c.duplicate_of_id
           WHERE c.id = ?`
        )
        .get(complaintId);

      res.status(201).json({
        complaint: formatComplaintRow(row, savedImages, true),
        aiAnalysis,
        potentialDuplicates: dupCheck.matches,
      });
    } catch (err) {
      console.error('Create complaint error:', err);
      res.status(500).json({ error: 'Unable to submit complaint right now. Please try again.' });
    }
  });
});

// Admin: update complaint status, department, priority, assigned officer, or post note
router.patch('/:id', requireAuth, requireRole('admin'), (req, res) => {
  const parsed = updateComplaintSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid update payload.' });
  }

  const db = getDb();
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM complaints WHERE id = ?').get(id);
  if (!existing) {
    return res.status(404).json({ error: 'Complaint not found.' });
  }

  const { status, priority, departmentId, assignedOfficer, resolutionNote, comment } = parsed.data;
  const nextStatus = status || existing.status;
  const nextPriority = priority || existing.priority;
  const nextDeptId =
    departmentId === null || departmentId === ''
      ? existing.department_id
      : departmentId !== undefined
      ? Number(departmentId)
      : existing.department_id;
  const nextOfficer =
    assignedOfficer !== undefined ? assignedOfficer || null : existing.assigned_officer;
  const nextResNote =
    resolutionNote !== undefined ? resolutionNote || null : existing.resolution_note;

  const nowIso = new Date().toISOString();
  const resolvedAt =
    nextStatus === 'Resolved'
      ? existing.resolved_at || nowIso
      : nextStatus === 'Rejected'
      ? existing.resolved_at
      : null;

  db.prepare(
    `UPDATE complaints
     SET status = ?, priority = ?, department_id = ?, assigned_officer = ?,
         resolution_note = ?, updated_at = ?, resolved_at = ?
     WHERE id = ?`
  ).run(nextStatus, nextPriority, nextDeptId, nextOfficer, nextResNote, nowIso, resolvedAt, id);

  const changeNotes = [];
  if (nextStatus !== existing.status) changeNotes.push(`Status changed to ${nextStatus}`);
  if (nextPriority !== existing.priority) changeNotes.push(`Priority adjusted to ${nextPriority}`);
  if (nextDeptId !== existing.department_id) {
    const dept = db.prepare('SELECT name FROM departments WHERE id = ?').get(nextDeptId);
    if (dept) changeNotes.push(`Assigned to ${dept.name}`);
  }
  if (nextOfficer && nextOfficer !== existing.assigned_officer) {
    changeNotes.push(`Officer: ${nextOfficer}`);
  }

  const timelineMsg =
    comment ||
    resolutionNote ||
    (changeNotes.length ? `${changeNotes.join('. ')}.` : 'Administrative review updated.');

  db.prepare(
    `INSERT INTO complaint_updates (complaint_id, actor_id, actor_role, actor_name, status_from, status_to, message, is_public, created_at)
     VALUES (?, ?, 'admin', ?, ?, ?, ?, 1, ?)`
  ).run(
    id,
    req.user.id,
    req.user.fullName,
    existing.status,
    nextStatus,
    timelineMsg,
    nowIso
  );

  // Notify citizen
  db.prepare(
    `INSERT INTO notifications (user_id, complaint_id, ticket_code, title, message, type, is_read, created_at)
     VALUES (?, ?, ?, ?, ?, ?, 0, ?)`
  ).run(
    existing.citizen_id,
    id,
    existing.ticket_code,
    nextStatus !== existing.status
      ? `${existing.ticket_code} updated to ${nextStatus}`
      : `New update on ${existing.ticket_code}`,
    timelineMsg.slice(0, 180),
    nextStatus === 'Resolved' ? 'resolved' : 'status',
    nowIso
  );

  const updatedRow = db
    .prepare(
      `SELECT c.*, d.name AS department_name, d.code AS department_code,
              u.full_name AS citizen_name, u.email AS citizen_email, u.phone AS citizen_phone,
              dup.ticket_code AS duplicate_ticket_code
       FROM complaints c
       LEFT JOIN departments d ON d.id = c.department_id
       LEFT JOIN users u ON u.id = c.citizen_id
       LEFT JOIN complaints dup ON dup.id = c.duplicate_of_id
       WHERE c.id = ?`
    )
    .get(id);

  const images = db
    .prepare('SELECT id, url, original_name AS originalName, mime_type AS mimeType, file_size AS fileSize FROM complaint_images WHERE complaint_id = ?')
    .all(id);

  const updates = db
    .prepare(
      `SELECT id, actor_role AS actorRole, actor_name AS actorName, status_from AS statusFrom,
              status_to AS statusTo, message, created_at AS createdAt
       FROM complaint_updates WHERE complaint_id = ? ORDER BY created_at ASC, id ASC`
    )
    .all(id);

  res.json({
    complaint: formatComplaintRow(updatedRow, images, true),
    updates,
  });
});

// Citizen follow-up comment on their own complaint
router.post('/:id/comments', requireAuth, (req, res) => {
  const message = String(req.body?.message || '').trim();
  if (message.length < 3 || message.length > 1000) {
    return res.status(400).json({ error: 'Comment must be between 3 and 1000 characters.' });
  }
  const db = getDb();
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM complaints WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Complaint not found.' });
  if (req.user.role !== 'admin' && existing.citizen_id !== req.user.id) {
    return res.status(403).json({ error: 'Not allowed to comment on this complaint.' });
  }

  const nowIso = new Date().toISOString();
  db.prepare(
    `INSERT INTO complaint_updates (complaint_id, actor_id, actor_role, actor_name, status_from, status_to, message, is_public, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)`
  ).run(id, req.user.id, req.user.role, req.user.fullName, existing.status, existing.status, message, nowIso);
  db.prepare('UPDATE complaints SET updated_at = ? WHERE id = ?').run(nowIso, id);

  const updates = db
    .prepare(
      `SELECT id, actor_role AS actorRole, actor_name AS actorName, status_from AS statusFrom,
              status_to AS statusTo, message, created_at AS createdAt
       FROM complaint_updates WHERE complaint_id = ? ORDER BY created_at ASC, id ASC`
    )
    .all(id);

  res.status(201).json({ updates });
});

// Upvote a complaint (community endorsement, requires auth)
router.post('/:id/upvote', requireAuth, (req, res) => {
  const db = getDb();
  const id = Number(req.params.id);
  const info = db.prepare('UPDATE complaints SET upvotes = upvotes + 1 WHERE id = ?').run(id);
  if (!info.changes) return res.status(404).json({ error: 'Complaint not found.' });
  const row = db.prepare('SELECT upvotes FROM complaints WHERE id = ?').get(id);
  res.json({ upvotes: row.upvotes });
});

export default router;
