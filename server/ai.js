import { config, CATEGORIES, PRIORITIES, CATEGORY_TO_DEPT_CODE } from './config.js';

const STOP_WORDS = new Set([
  'the', 'is', 'at', 'which', 'on', 'a', 'an', 'and', 'or', 'of', 'to', 'in', 'for',
  'with', 'by', 'from', 'as', 'that', 'this', 'it', 'be', 'are', 'was', 'were', 'been',
  'has', 'have', 'had', 'not', 'but', 'there', 'near', 'very', 'also', 'since', 'last',
  'please', 'help', 'area', 'road', 'street', 'issue', 'problem', 'complaint', 'days',
  'day', 'week', 'weeks', 'month', 'months', 'people', 'many', 'more', 'due', 'causing',
  'our', 'their', 'they', 'them', 'can', 'will', 'would', 'should', 'need', 'urgent',
  'needs', 'facing', 'around', 'opposite', 'behind', 'front', 'side', 'zone', 'ward',
]);

const CATEGORY_RULES = {
  'Roads & Potholes': {
    keywords: [
      ['pothole', 5], ['crater', 5], ['asphalt', 4], ['tarmac', 4], ['speed breaker', 4],
      ['road damage', 5], ['broken road', 5], ['cave in', 5], ['caved in', 5], ['sinkhole', 6],
      ['footpath', 3], ['sidewalk', 3], ['pavement', 3], ['manhole', 4], ['open manhole', 6],
      ['resurfacing', 4], ['tar', 3], ['gravel', 2], ['divider', 3], ['flyover', 2], ['highway', 3],
      ['road', 2], ['cracks', 3], ['uneven', 3],
    ],
  },
  'Water Supply': {
    keywords: [
      ['water supply', 6], ['no water', 6], ['drinking water', 5], ['pipeline', 5],
      ['water leak', 6], ['pipe burst', 6], ['burst pipe', 6], ['contaminated water', 6],
      ['dirty water', 5], ['muddy water', 5], ['low pressure', 4], ['water pressure', 4],
      ['tanker', 4], ['borewell', 4], ['tap', 3], ['jal board', 5], ['water', 2], ['valve', 3],
      ['shortage', 3], ['supply', 2],
    ],
  },
  'Sanitation & Waste': {
    keywords: [
      ['garbage', 6], ['trash', 5], ['waste', 4], ['dump', 5], ['dumping', 5], ['litter', 4],
      ['dustbin', 5], ['bin', 3], ['overflowing', 4], ['sewage', 4], ['foul smell', 5],
      ['stink', 4], ['dead animal', 6], ['sweeping', 4], ['sanitation', 5], ['cleanliness', 4],
      ['compost', 3], ['plastic', 3], ['debris', 3], ['collection van', 5], ['uncollected', 5],
      ['open defecation', 5], ['public toilet', 5], ['urinal', 4],
    ],
  },
  'Street Lighting': {
    keywords: [
      ['street light', 6], ['streetlight', 6], ['lamp post', 5], ['lamppost', 5],
      ['dark street', 5], ['darkness', 4], ['led light', 5], ['pole light', 5],
      ['flickering', 4], ['not glowing', 5], ['unlit', 5], ['bulb', 3], ['light pole', 5],
      ['pitch dark', 6], ['no lighting', 5], ['streetlamp', 6], ['dark', 2], ['lighting', 4],
    ],
  },
  'Drainage & Flooding': {
    keywords: [
      ['drainage', 6], ['drain', 5], ['waterlogging', 6], ['water logging', 6], ['flood', 6],
      ['flooding', 6], ['overflow', 4], ['clogged', 5], ['blocked drain', 6], ['choked', 5],
      ['storm water', 6], ['stormwater', 6], ['sewer', 5], ['nallah', 5], ['nala', 5],
      ['stagnant water', 5], ['rainwater', 4], ['monsoon', 3], ['submerged', 5], ['gutter', 5],
    ],
  },
  'Traffic & Signals': {
    keywords: [
      ['traffic signal', 6], ['signal not working', 6], ['red light', 4], ['traffic jam', 5],
      ['congestion', 4], ['zebra crossing', 5], ['signboard', 4], ['wrong side', 4],
      ['illegal parking', 5], ['encroachment', 4], ['junction', 3], ['intersection', 3],
      ['traffic light', 6], ['bottleneck', 4], ['barricade', 3], ['parking', 3], ['traffic', 3],
    ],
  },
  'Electricity & Power': {
    keywords: [
      ['power cut', 6], ['blackout', 6], ['transformer', 6], ['voltage', 5], ['fluctuation', 5],
      ['exposed wire', 7], ['live wire', 7], ['dangling wire', 6], ['hanging cable', 5],
      ['sparking', 7], ['short circuit', 7], ['electricity', 5], ['power outage', 6],
      ['electric pole', 6], ['cable', 3], ['feeder', 4], ['substation', 5], ['meter', 2],
    ],
  },
  'Public Safety': {
    keywords: [
      ['safety', 4], ['crime', 5], ['stray dog', 6], ['dog bite', 6], ['harassment', 6],
      ['accident', 5], ['unsafe', 5], ['hazard', 5], ['broken railing', 5], ['fallen tree', 5],
      ['collapse', 6], ['weak wall', 5], ['open pit', 6], ['cctv', 4], ['theft', 5],
      ['dangerous', 4], ['fire hazard', 6], ['injury', 5], ['injured', 5],
    ],
  },
  'Parks & Public Spaces': {
    keywords: [
      ['park', 5], ['garden', 5], ['playground', 5], ['bench', 4], ['fountain', 4],
      ['jogging track', 5], ['swing', 4], ['overgrown grass', 5], ['bush', 3], ['tree pruning', 5],
      ['lawn', 4], ['public ground', 5], ['community hall', 4], ['bus shelter', 5],
      ['encroached park', 6], ['sports ground', 5], ['pavilion', 3],
    ],
  },
  'Noise & Pollution': {
    keywords: [
      ['noise', 6], ['loudspeaker', 6], ['dj', 5], ['decibel', 6], ['smoke', 5],
      ['air pollution', 6], ['dust', 4], ['burning garbage', 6], ['fumes', 5], ['chemical', 5],
      ['factory', 4], ['construction noise', 6], ['pollution', 5], ['smog', 5], ['odour', 4],
      ['honking', 4], ['emission', 5], ['toxic', 6],
    ],
  },
};

const PRIORITY_RULES = {
  safetyHazards: {
    weight: 32,
    terms: [
      'live wire', 'exposed wire', 'sparking', 'short circuit', 'open manhole',
      'sinkhole', 'collapse', 'caved in', 'accident', 'injured', 'injury', 'dog bite',
      'contaminated water', 'sewage mixing', 'toxic', 'fire hazard', 'dangerous',
      'fallen tree', 'electrocuted', 'life threatening', 'fatal', 'flooding', 'submerged',
      'burst pipe', 'open pit', 'chemical leak', 'gas leak',
    ],
    reason: 'Direct public safety or health hazard detected',
  },
  vulnerableProximity: {
    weight: 18,
    terms: [
      'hospital', 'clinic', 'school', 'college', 'university', 'primary', 'children',
      'elderly', 'senior citizen', 'metro', 'railway', 'bus stand', 'market', 'temple',
      'ambulance', 'nursing home', 'hostel',
    ],
    reason: 'Located near sensitive infrastructure or vulnerable commuters',
  },
  wideImpact: {
    weight: 16,
    terms: [
      'entire', 'whole', 'hundreds', 'thousands', 'highway', 'main road', 'arterial',
      'junction', 'expressway', 'sector', 'ward', 'colony', 'locality', 'multiple',
      'complete blackout', 'completely blocked', 'severe traffic', 'major', 'widespread',
    ],
    reason: 'Wide community or major corridor impact indicated',
  },
  chronicDuration: {
    weight: 14,
    terms: [
      'weeks', 'months', 'days', 'repeatedly', 'again', 'ignored', 'no action',
      'multiple complaints', 'since last', 'every monsoon', 'persistent', 'continuous',
      'overdue', 'long time', 'daily',
    ],
    reason: 'Recurring or unresolved chronic issue',
  },
  weatherAmplifier: {
    weight: 10,
    terms: [
      'rain', 'monsoon', 'storm', 'waterlogging', 'drain', 'mosquito', 'dengue',
      'malaria', 'heatwave', 'night', 'pitch dark', 'visibility',
    ],
    reason: 'Environmental or seasonal risk amplifies urgency',
  },
};

export function getAiStatus() {
  const configured = Boolean(config.geminiApiKey);
  return {
    geminiConfigured: configured,
    provider: configured ? 'gemini' : 'rule-based',
    modeLabel: configured ? 'Gemini AI' : 'Rule-Based Fallback',
    model: configured ? config.geminiModel : 'civicsense-rules-v2',
  };
}

function makeAiMeta(provider, fallbackReason = null) {
  return {
    provider,
    modeLabel: provider === 'gemini' ? 'Gemini AI' : 'Rule-Based Fallback',
    model: provider === 'gemini' ? config.geminiModel : 'civicsense-rules-v2',
    generatedAt: new Date().toISOString(),
    ...(fallbackReason ? { fallbackReason } : {}),
  };
}

async function callGeminiJson(prompt) {
  if (!config.geminiApiKey) {
    throw new Error('GEMINI_API_KEY not configured');
  }
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    config.geminiModel
  )}:generateContent?key=${encodeURIComponent(config.geminiApiKey)}`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.2,
          responseMimeType: 'application/json',
        },
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => '');
      throw new Error(`Gemini API HTTP ${response.status}: ${errText.slice(0, 140)}`);
    }

    const data = await response.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) throw new Error('Empty Gemini response');
    const clean = text.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim();
    return JSON.parse(clean);
  } finally {
    clearTimeout(timeout);
  }
}

export function classifyRuleBased(title = '', description = '', userCategory = '') {
  const combined = `${title} ${description}`.toLowerCase();
  const scores = [];

  for (const [category, rule] of Object.entries(CATEGORY_RULES)) {
    let score = 0;
    const matchedKeywords = [];
    for (const [term, weight] of rule.keywords) {
      if (combined.includes(term)) {
        score += weight;
        matchedKeywords.push(term);
      }
    }
    if (score > 0) {
      scores.push({ category, score, matchedKeywords });
    }
  }

  scores.sort((a, b) => b.score - a.score);

  const best = scores[0];
  const totalScore = scores.reduce((sum, s) => sum + s.score, 0) || 1;
  const fallbackCategory =
    CATEGORIES.includes(userCategory) ? userCategory : 'Roads & Potholes';

  const suggestedCategory = best ? best.category : fallbackCategory;
  const confidence = best
    ? Math.min(96, Math.max(48, Math.round((best.score / totalScore) * 100 + Math.min(25, best.score * 2))))
    : 38;

  // Priority scoring with explainable factors
  let priorityScore = 24;
  const priorityFactors = [
    {
      label: 'Baseline civic report score',
      impact: 24,
      reason: 'Standard initial triage weight for a verified public report',
    },
  ];

  for (const rule of Object.values(PRIORITY_RULES)) {
    const hits = rule.terms.filter((t) => combined.includes(t));
    if (hits.length > 0) {
      const scaled = Math.min(rule.weight + 6, rule.weight + Math.min(6, (hits.length - 1) * 3));
      priorityScore += scaled;
      priorityFactors.push({
        label: rule.reason,
        impact: scaled,
        reason: `Matched: ${hits.slice(0, 3).map((h) => `"${h}"`).join(', ')}`,
      });
    }
  }

  // Slight category baseline bump for inherently high-risk utilities
  if (['Electricity & Power', 'Drainage & Flooding', 'Public Safety'].includes(suggestedCategory)) {
    priorityScore += 6;
    priorityFactors.push({
      label: 'High-risk infrastructure domain',
      impact: 6,
      reason: `${suggestedCategory} incidents carry elevated escalation risk`,
    });
  }

  priorityScore = Math.min(99, Math.max(15, priorityScore));

  let priority = 'Low';
  if (priorityScore >= 76) priority = 'Critical';
  else if (priorityScore >= 56) priority = 'High';
  else if (priorityScore >= 36) priority = 'Medium';

  const urgencyTone =
    priority === 'Critical'
      ? 'Immediate Dispatch Recommended'
      : priority === 'High'
      ? 'Priority Field Inspection'
      : priority === 'Medium'
      ? 'Scheduled Municipal Action'
      : 'Routine Maintenance Queue';

  const deptCode = CATEGORY_TO_DEPT_CODE[suggestedCategory] || 'PWD';
  const topTerms = best?.matchedKeywords?.slice(0, 5) || [];

  const summary = buildConciseSummary(title, description, suggestedCategory, priority);

  return {
    suggestedCategory,
    confidence,
    alternateCategories: scores.slice(1, 3).map((s) => ({
      category: s.category,
      confidence: Math.round((s.score / totalScore) * 100),
    })),
    priority,
    priorityScore,
    priorityFactors,
    recommendedDeptCode: deptCode,
    urgencyTone,
    summary,
    keywords: topTerms,
    sentiment: priorityScore >= 70 ? 'Urgent / Distressed' : priorityScore >= 45 ? 'Concerned' : 'Informational',
    estimatedSlaHours:
      priority === 'Critical' ? 12 : priority === 'High' ? 24 : priority === 'Medium' ? 72 : 120,
    aiMeta: makeAiMeta('rule-based'),
  };
}

function buildConciseSummary(title, description, category, priority) {
  const cleanTitle = (title || '').trim().replace(/\.$/, '');
  const cleanDesc = (description || '').trim().replace(/\s+/g, ' ');
  if (!cleanDesc) {
    return `${priority}-priority ${category.toLowerCase()} issue reported: ${cleanTitle || 'unspecified location'}.`;
  }
  const firstSentence = cleanDesc.split(/(?<=[.!?])\s+/)[0] || cleanDesc;
  const trimmed = firstSentence.length > 135 ? `${firstSentence.slice(0, 132).trim()}...` : firstSentence;
  return `${cleanTitle ? `${cleanTitle} — ` : ''}${trimmed}`;
}

export async function analyzeComplaint({ title, description, category = '', city = '', state = '', locality = '' }) {
  const fallback = classifyRuleBased(title, description, category);

  if (!config.geminiApiKey) {
    return fallback;
  }

  try {
    const prompt = `You are CivicSense AI, an Indian municipal civic issue triage engine.
Analyze the following citizen complaint and return STRICT JSON matching this exact structure:
{
  "suggestedCategory": one of ${JSON.stringify(CATEGORIES)},
  "confidence": integer 0-100,
  "priority": one of ${JSON.stringify(PRIORITIES)},
  "priorityScore": integer 0-100,
  "priorityFactors": [{"label": "string", "impact": integer, "reason": "string"}],
  "summary": "single concise sentence under 160 chars",
  "keywords": ["up to 5 short keywords"],
  "sentiment": "Urgent / Distressed" | "Concerned" | "Informational",
  "urgencyTone": "short action label",
  "estimatedSlaHours": integer
}

Complaint:
- Title: ${title}
- Description: ${description}
- User selected category: ${category || 'None'}
- Location: ${locality ? `${locality}, ` : ''}${city || ''}${state ? `, ${state}` : ''}
`;

    const result = await callGeminiJson(prompt);
    const suggestedCategory = CATEGORIES.includes(result.suggestedCategory)
      ? result.suggestedCategory
      : fallback.suggestedCategory;
    const priority = PRIORITIES.includes(result.priority)
      ? result.priority
      : fallback.priority;

    return {
      ...fallback,
      suggestedCategory,
      confidence: Math.min(99, Math.max(40, Number(result.confidence) || fallback.confidence)),
      priority,
      priorityScore: Math.min(100, Math.max(1, Number(result.priorityScore) || fallback.priorityScore)),
      priorityFactors:
        Array.isArray(result.priorityFactors) && result.priorityFactors.length > 0
          ? result.priorityFactors.slice(0, 5).map((f) => ({
              label: String(f.label || 'Risk factor').slice(0, 80),
              impact: Number(f.impact) || 10,
              reason: String(f.reason || '').slice(0, 140),
            }))
          : fallback.priorityFactors,
      recommendedDeptCode: CATEGORY_TO_DEPT_CODE[suggestedCategory] || fallback.recommendedDeptCode,
      urgencyTone: String(result.urgencyTone || fallback.urgencyTone).slice(0, 60),
      summary: String(result.summary || fallback.summary).slice(0, 220),
      keywords: Array.isArray(result.keywords) ? result.keywords.slice(0, 5).map(String) : fallback.keywords,
      sentiment: String(result.sentiment || fallback.sentiment),
      estimatedSlaHours: Number(result.estimatedSlaHours) || fallback.estimatedSlaHours,
      aiMeta: makeAiMeta('gemini'),
    };
  } catch (err) {
    return {
      ...fallback,
      aiMeta: makeAiMeta('rule-based', err.message || 'Gemini unavailable'),
    };
  }
}

// Tokenize text for duplicate detection
function tokenize(text) {
  return (text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w))
    .map((w) => w.replace(/(ing|ed|es|s)$/, ''));
}

function jaccardSimilarity(tokensA, tokensB) {
  const setA = new Set(tokensA);
  const setB = new Set(tokensB);
  if (setA.size === 0 || setB.size === 0) return 0;
  let intersection = 0;
  for (const t of setA) {
    if (setB.has(t)) intersection++;
  }
  const union = setA.size + setB.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

function cosineSimilarity(tokensA, tokensB) {
  if (tokensA.length === 0 || tokensB.length === 0) return 0;
  const freqA = new Map();
  const freqB = new Map();
  for (const t of tokensA) freqA.set(t, (freqA.get(t) || 0) + 1);
  for (const t of tokensB) freqB.set(t, (freqB.get(t) || 0) + 1);
  let dot = 0;
  let magA = 0;
  let magB = 0;
  for (const [k, v] of freqA) {
    magA += v * v;
    if (freqB.has(k)) dot += v * freqB.get(k);
  }
  for (const v of freqB.values()) magB += v * v;
  const denom = Math.sqrt(magA) * Math.sqrt(magB);
  return denom === 0 ? 0 : dot / denom;
}

function haversineKm(lat1, lon1, lat2, lon2) {
  if (
    lat1 == null || lon1 == null || lat2 == null || lon2 == null ||
    Number.isNaN(lat1) || Number.isNaN(lon1) || Number.isNaN(lat2) || Number.isNaN(lon2)
  ) {
    return null;
  }
  const toRad = (d) => (d * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function detectDuplicates(db, draft, excludeId = null) {
  const { title = '', description = '', category = '', city = '', state = '', locality = '', latitude = null, longitude = null } = draft;
  const draftTokens = tokenize(`${title} ${description} ${locality}`);
  if (draftTokens.length === 0 && !city) {
    return { matches: [], aiMeta: makeAiMeta('rule-based') };
  }

  let sql = `
    SELECT id, ticket_code, title, description, category, status, priority,
           state, city, locality, latitude, longitude, ai_summary, created_at
    FROM complaints
    WHERE status != 'Rejected'
  `;
  const params = [];
  if (excludeId) {
    sql += ' AND id != ?';
    params.push(excludeId);
  }
  if (city) {
    // Prioritize same city or same state to keep comparison fast and relevant
    sql += ' AND (LOWER(city) = LOWER(?) OR LOWER(state) = LOWER(?))';
    params.push(city, state || '');
  }
  sql += ' ORDER BY created_at DESC LIMIT 150';

  const candidates = db.prepare(sql).all(...params);
  const matches = [];

  for (const c of candidates) {
    const cTokens = tokenize(`${c.title} ${c.description} ${c.locality || ''}`);
    const jaccard = jaccardSimilarity(draftTokens, cTokens);
    const cosine = cosineSimilarity(draftTokens, cTokens);
    const textScore = (jaccard * 0.45 + cosine * 0.55) * 62;

    let total = textScore;
    const reasons = [];

    if (cosine >= 0.28 || jaccard >= 0.2) {
      reasons.push(`${Math.round(Math.max(cosine, jaccard) * 100)}% keyword overlap`);
    }

    const sameCategory = category && c.category.toLowerCase() === category.toLowerCase();
    if (sameCategory) {
      total += 16;
      reasons.push('Same category');
    }

    const sameCity = city && c.city.toLowerCase() === city.toLowerCase();
    if (sameCity) {
      total += 10;
    }

    const sameLocality =
      locality &&
      c.locality &&
      (c.locality.toLowerCase().includes(locality.toLowerCase()) ||
        locality.toLowerCase().includes(c.locality.toLowerCase()));
    if (sameLocality) {
      total += 14;
      reasons.push(`Same locality (${c.locality})`);
    }

    const distKm = haversineKm(
      latitude != null ? Number(latitude) : null,
      longitude != null ? Number(longitude) : null,
      c.latitude,
      c.longitude
    );
    if (distKm !== null && distKm <= 2.5) {
      total += 12;
      reasons.push(`${distKm.toFixed(1)} km apart`);
    } else if (distKm !== null && distKm <= 8 && sameCity) {
      total += 6;
    }

    // Recency bonus (within 21 days)
    const ageDays = (Date.now() - new Date(c.created_at).getTime()) / (1000 * 60 * 60 * 24);
    if (ageDays <= 21) {
      total += 5;
      if (ageDays <= 7) reasons.push('Reported this week');
    }

    const similarity = Math.min(98, Math.round(total));
    // Require meaningful text overlap OR very tight locality+category match
    if (similarity >= 44 && (cosine >= 0.14 || jaccard >= 0.12 || (sameCategory && sameLocality))) {
      matches.push({
        id: c.id,
        ticketCode: c.ticket_code,
        title: c.title,
        category: c.category,
        status: c.status,
        priority: c.priority,
        city: c.city,
        state: c.state,
        locality: c.locality,
        summary: c.ai_summary || buildConciseSummary(c.title, c.description, c.category, c.priority),
        similarity,
        reasons: reasons.slice(0, 4),
        createdAt: c.created_at,
      });
    }
  }

  matches.sort((a, b) => b.similarity - a.similarity);

  return {
    matches: matches.slice(0, 4),
    aiMeta: makeAiMeta('rule-based'),
  };
}

export function buildRuleBasedInsights(analytics) {
  const { kpis, byCategory, byState, byCity, byDepartment, monthlyTrends, priorityBreakdown } = analytics;
  const insights = [];

  // 1. Resolution velocity & backlog health
  const rate = kpis.resolutionRate;
  insights.push({
    id: 'resolution-health',
    severity: rate >= 60 ? 'positive' : rate >= 40 ? 'warning' : 'critical',
    tag: 'Performance',
    title:
      rate >= 60
        ? `Strong resolution rate at ${rate}% across active regions`
        : `Resolution rate at ${rate}% trails the 65% target SLA`,
    detail: `Out of ${kpis.total} total citizen reports, ${kpis.resolved} are resolved and ${kpis.open} remain active (average turnaround: ${kpis.avgResolutionHours} hrs).`,
    recommendation:
      rate >= 60
        ? 'Scale best-practice dispatch playbooks from top-performing departments to lagging wards.'
        : 'Prioritize aging "Assigned" and "In Progress" tickets older than 72 hours with weekly SLA escalations.',
    metric: `${rate}% resolved`,
  });

  // 2. Top hotspot city
  if (byCity && byCity.length > 0) {
    const topCity = byCity[0];
    const cityShare = kpis.total > 0 ? Math.round((topCity.total / kpis.total) * 100) : 0;
    insights.push({
      id: 'hotspot-city',
      severity: topCity.critical > 2 ? 'critical' : 'info',
      tag: 'Geographic Hotspot',
      title: `${topCity.city} (${topCity.state}) leads complaint volume`,
      detail: `${topCity.city} accounts for ${topCity.total} reports (${cityShare}% of national volume), including ${topCity.critical} critical and ${topCity.open} open tickets.`,
      recommendation: `Deploy a dedicated rapid-response squad in ${topCity.city} focused on its dominant civic category and audit recurring localities.`,
      metric: `${topCity.total} tickets`,
    });
  }

  // 3. Dominant category pressure
  if (byCategory && byCategory.length > 0) {
    const topCat = byCategory[0];
    const catShare = kpis.total > 0 ? Math.round((topCat.count / kpis.total) * 100) : 0;
    insights.push({
      id: 'category-surge',
      severity: 'warning',
      tag: 'Category Demand',
      title: `${topCat.category} represents ${catShare}% of all reported issues`,
      detail: `${topCat.count} cases logged nationwide with ${topCat.resolved || 0} resolved so far (${topCat.count ? Math.round(((topCat.resolved || 0) / topCat.count) * 100) : 0}% closure rate).`,
      recommendation: `Shift preventive maintenance budgets toward ${topCat.category} and bundle nearby ward inspections to reduce repeat complaints.`,
      metric: `${topCat.count} cases`,
    });
  }

  // 4. Critical open queue
  if (kpis.criticalOpen > 0) {
    insights.push({
      id: 'critical-queue',
      severity: kpis.criticalOpen >= 5 ? 'critical' : 'warning',
      tag: 'SLA Risk',
      title: `${kpis.criticalOpen} critical-priority issues remain unresolved`,
      detail: `Critical tickets involve potential public safety hazards, live electrical faults, water contamination, or severe road collapses.`,
      recommendation: 'Trigger immediate 12-hour field verification and escalate overdue critical tickets directly to zonal commissioners.',
      metric: `${kpis.criticalOpen} critical open`,
    });
  }

  // 5. Department benchmark
  if (byDepartment && byDepartment.length > 1) {
    const sorted = [...byDepartment].filter((d) => d.total >= 2).sort((a, b) => b.resolutionRate - a.resolutionRate);
    const bestDept = sorted[0];
    const slowestDept = sorted[sorted.length - 1];
    if (bestDept && slowestDept && bestDept.name !== slowestDept.name) {
      insights.push({
        id: 'dept-benchmark',
        severity: 'info',
        tag: 'Department SLA',
        title: `${bestDept.name} outperforms ${slowestDept.name} by ${Math.max(0, bestDept.resolutionRate - slowestDept.resolutionRate)} pts`,
        detail: `${bestDept.name} closes ${bestDept.resolutionRate}% of assigned tickets, while ${slowestDept.name} stands at ${slowestDept.resolutionRate}%.`,
        recommendation: `Rebalance field crew capacity toward ${slowestDept.name} and automate duplicate ticket consolidation before crew dispatch.`,
        metric: `${slowestDept.resolutionRate}% vs ${bestDept.resolutionRate}%`,
      });
    }
  }

  // 6. Monthly trend observation
  if (monthlyTrends && monthlyTrends.length >= 2) {
    const last = monthlyTrends[monthlyTrends.length - 1];
    const prev = monthlyTrends[monthlyTrends.length - 2];
    const diff = last.reported - prev.reported;
    const pct = prev.reported > 0 ? Math.round((diff / prev.reported) * 100) : 0;
    insights.push({
      id: 'trend-momentum',
      severity: diff > 2 ? 'warning' : 'positive',
      tag: 'Volume Trend',
      title:
        diff > 0
          ? `Monthly submissions rose ${Math.abs(pct)}% in ${last.label}`
          : diff < 0
          ? `Monthly submissions eased ${Math.abs(pct)}% in ${last.label}`
          : `Monthly submissions held steady in ${last.label}`,
      detail: `${last.reported} new reports and ${last.resolved} closures recorded in ${last.label} compared to ${prev.reported} reports in ${prev.label}.`,
      recommendation:
        diff > 0
          ? 'Monitor surging categories closely and ensure ward call centers pre-screen duplicates during peak inflow.'
          : 'Capitalize on calmer intake to clear legacy backlog tickets across high-density states.',
      metric: `${diff >= 0 ? '+' : ''}${pct}% MoM`,
    });
  }

  // 7. Potential duplicates note
  if (kpis.potentialDuplicates > 0) {
    insights.push({
      id: 'duplicate-efficiency',
      severity: 'info',
      tag: 'AI Efficiency',
      title: `${kpis.potentialDuplicates} linked duplicate reports consolidated`,
      detail: `AI duplicate detection prevented redundant field dispatches by clustering closely matching civic issues.`,
      recommendation: 'Enable auto-linking reminders on citizen submission forms to keep crew routing lean.',
      metric: `${kpis.potentialDuplicates} linked`,
    });
  }

  return {
    executiveSummary: `Across ${kpis.statesCovered} Indian states and ${kpis.citiesCovered} cities, CivicSense AI tracks ${kpis.total} civic complaints with a ${kpis.resolutionRate}% resolution rate. ${kpis.criticalOpen} critical issues currently require immediate attention${byCategory?.[0] ? `, led by ${byCategory[0].category}` : ''}.`,
    insights: insights.slice(0, 6),
    aiMeta: makeAiMeta('rule-based'),
  };
}

export async function generateAnalyticsInsights(analytics) {
  const fallback = buildRuleBasedInsights(analytics);
  if (!config.geminiApiKey) {
    return fallback;
  }

  try {
    const compact = {
      kpis: analytics.kpis,
      topCategories: analytics.byCategory.slice(0, 6),
      topCities: analytics.byCity.slice(0, 6),
      topStates: analytics.byState.slice(0, 6),
      departments: analytics.byDepartment.slice(0, 8),
      monthlyTrends: analytics.monthlyTrends,
      priorityBreakdown: analytics.priorityBreakdown,
    };

    const prompt = `You are a senior civic data analyst for India's CivicSense AI platform.
Based strictly on this aggregated analytics snapshot (no personal data), generate an executive summary and 5 actionable insights.
Return STRICT JSON:
{
  "executiveSummary": "2 crisp sentences summarizing overall performance and top priority",
  "insights": [
    {
      "id": "slug",
      "severity": "positive" | "warning" | "critical" | "info",
      "tag": "2-word label",
      "title": "concise insight headline",
      "detail": "1-2 sentences grounded in exact numbers from the snapshot",
      "recommendation": "concrete operational action for municipal administrators",
      "metric": "short metric chip e.g. 64% resolved"
    }
  ]
}

Snapshot:
${JSON.stringify(compact)}`;

    const parsed = await callGeminiJson(prompt);
    if (!parsed.executiveSummary || !Array.isArray(parsed.insights) || parsed.insights.length === 0) {
      throw new Error('Incomplete Gemini insights structure');
    }

    return {
      executiveSummary: String(parsed.executiveSummary),
      insights: parsed.insights.slice(0, 6).map((item, idx) => ({
        id: String(item.id || `insight-${idx}`),
        severity: ['positive', 'warning', 'critical', 'info'].includes(item.severity)
          ? item.severity
          : 'info',
        tag: String(item.tag || 'Insight'),
        title: String(item.title || 'Operational Insight'),
        detail: String(item.detail || ''),
        recommendation: String(item.recommendation || ''),
        metric: String(item.metric || ''),
      })),
      aiMeta: makeAiMeta('gemini'),
    };
  } catch (err) {
    return {
      ...fallback,
      aiMeta: makeAiMeta('rule-based', err.message || 'Gemini unavailable'),
    };
  }
}
