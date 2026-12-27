import express from 'express';
import { getDb } from '../db.js';
import { requireAuth } from '../auth.js';
import {
  getAiStatus,
  analyzeComplaint,
  detectDuplicates,
  generateAnalyticsInsights,
} from '../ai.js';
import { computeAnalytics } from '../analytics.js';

const router = express.Router();

// Transparency endpoint: lets UI show whether Gemini API or Rule-Based Fallback is active
router.get('/status', (_req, res) => {
  res.json(getAiStatus());
});

// Live AI triage preview during complaint composition (authenticated citizens & admins)
router.post('/analyze-draft', requireAuth, async (req, res) => {
  const title = String(req.body?.title || '').trim();
  const description = String(req.body?.description || '').trim();
  if (title.length < 3 && description.length < 10) {
    return res.status(400).json({
      error: 'Please enter a short title or description so AI can analyze the issue.',
    });
  }

  try {
    const db = getDb();
    const analysis = await analyzeComplaint({
      title,
      description,
      category: String(req.body?.category || ''),
      city: String(req.body?.city || ''),
      state: String(req.body?.state || ''),
      locality: String(req.body?.locality || ''),
    });

    const duplicates = detectDuplicates(db, {
      title,
      description,
      category: analysis.suggestedCategory,
      city: String(req.body?.city || ''),
      state: String(req.body?.state || ''),
      locality: String(req.body?.locality || ''),
      latitude: req.body?.latitude ?? null,
      longitude: req.body?.longitude ?? null,
    });

    res.json({
      analysis,
      duplicates: duplicates.matches,
    });
  } catch (err) {
    console.error('AI analyze-draft error:', err);
    res.status(500).json({ error: 'AI analysis failed. Please try again.' });
  }
});

// Standalone duplicate check
router.post('/detect-duplicates', requireAuth, (req, res) => {
  const db = getDb();
  const result = detectDuplicates(db, {
    title: String(req.body?.title || ''),
    description: String(req.body?.description || ''),
    category: String(req.body?.category || ''),
    city: String(req.body?.city || ''),
    state: String(req.body?.state || ''),
    locality: String(req.body?.locality || ''),
    latitude: req.body?.latitude ?? null,
    longitude: req.body?.longitude ?? null,
  });
  res.json(result);
});

// AI-generated insights over aggregated analytics (safe for public dashboard too — zero PII)
router.get('/insights', async (req, res) => {
  try {
    const db = getDb();
    const filters = {
      state: req.query.state,
      city: req.query.city,
      category: req.query.category,
      days: req.query.days,
    };
    const analytics = computeAnalytics(db, filters, { includePiiFreeRecent: false });
    const insights = await generateAnalyticsInsights(analytics);
    res.json(insights);
  } catch (err) {
    console.error('AI insights error:', err);
    res.status(500).json({ error: 'Unable to generate analytics insights right now.' });
  }
});

export default router;
