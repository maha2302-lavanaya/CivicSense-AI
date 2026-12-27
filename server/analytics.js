import { CATEGORIES, PRIORITIES, STATUSES } from './config.js';

function buildFilterClause(filters = {}) {
  const where = [];
  const params = [];

  if (filters.state && filters.state !== 'All') {
    where.push('c.state = ?');
    params.push(filters.state);
  }
  if (filters.city && filters.city !== 'All') {
    where.push('c.city = ?');
    params.push(filters.city);
  }
  if (filters.category && filters.category !== 'All') {
    where.push('c.category = ?');
    params.push(filters.category);
  }
  if (filters.status && filters.status !== 'All') {
    where.push('c.status = ?');
    params.push(filters.status);
  }
  if (filters.priority && filters.priority !== 'All') {
    where.push('c.priority = ?');
    params.push(filters.priority);
  }
  if (filters.days && Number(filters.days) > 0) {
    where.push(`c.created_at >= datetime('now', ?)`);
    params.push(`-${Number(filters.days)} days`);
  }

  return {
    sql: where.length ? `WHERE ${where.join(' AND ')}` : '',
    params,
  };
}

export function computeAnalytics(db, filters = {}, { includePiiFreeRecent = true } = {}) {
  const { sql: whereSql, params } = buildFilterClause(filters);

  const totalsRow = db
    .prepare(
      `
      SELECT
        COUNT(*) AS total,
        SUM(CASE WHEN c.status = 'Resolved' THEN 1 ELSE 0 END) AS resolved,
        SUM(CASE WHEN c.status IN ('Submitted', 'Under Review', 'Assigned', 'In Progress') THEN 1 ELSE 0 END) AS open,
        SUM(CASE WHEN c.status IN ('Submitted', 'Under Review') THEN 1 ELSE 0 END) AS pending,
        SUM(CASE WHEN c.status IN ('Assigned', 'In Progress') THEN 1 ELSE 0 END) AS inProgress,
        SUM(CASE WHEN c.status = 'Rejected' THEN 1 ELSE 0 END) AS rejected,
        SUM(CASE WHEN c.priority = 'Critical' THEN 1 ELSE 0 END) AS criticalTotal,
        SUM(CASE WHEN c.priority = 'Critical' AND c.status NOT IN ('Resolved', 'Rejected') THEN 1 ELSE 0 END) AS criticalOpen,
        SUM(CASE WHEN c.priority = 'High' AND c.status NOT IN ('Resolved', 'Rejected') THEN 1 ELSE 0 END) AS highOpen,
        SUM(CASE WHEN c.duplicate_of_id IS NOT NULL THEN 1 ELSE 0 END) AS potentialDuplicates,
        COUNT(DISTINCT c.state) AS statesCovered,
        COUNT(DISTINCT c.city) AS citiesCovered,
        AVG(
          CASE WHEN c.resolved_at IS NOT NULL
            THEN (julianday(c.resolved_at) - julianday(c.created_at)) * 24.0
            ELSE NULL
          END
        ) AS avgResolutionHours
      FROM complaints c
      ${whereSql}
    `
    )
    .get(...params);

  const total = Number(totalsRow?.total || 0);
  const resolved = Number(totalsRow?.resolved || 0);
  const resolutionRate = total > 0 ? Math.round((resolved / total) * 100) : 0;

  // This month vs last month delta
  const momRow = db
    .prepare(
      `
      SELECT
        SUM(CASE WHEN strftime('%Y-%m', created_at) = strftime('%Y-%m', 'now') THEN 1 ELSE 0 END) AS thisMonth,
        SUM(CASE WHEN strftime('%Y-%m', created_at) = strftime('%Y-%m', 'now', '-1 month') THEN 1 ELSE 0 END) AS lastMonth
      FROM complaints c
      ${whereSql}
    `
    )
    .get(...params);

  const byCategoryRaw = db
    .prepare(
      `
      SELECT
        c.category,
        COUNT(*) AS count,
        SUM(CASE WHEN c.status = 'Resolved' THEN 1 ELSE 0 END) AS resolved,
        SUM(CASE WHEN c.priority IN ('Critical', 'High') THEN 1 ELSE 0 END) AS highUrgency
      FROM complaints c
      ${whereSql}
      GROUP BY c.category
      ORDER BY count DESC
    `
    )
    .all(...params);

  const catMap = new Map(byCategoryRaw.map((r) => [r.category, r]));
  const byCategory = byCategoryRaw.length
    ? byCategoryRaw.map((r) => ({
        category: r.category,
        count: Number(r.count),
        resolved: Number(r.resolved || 0),
        open: Number(r.count) - Number(r.resolved || 0),
        highUrgency: Number(r.highUrgency || 0),
        resolutionRate: r.count ? Math.round((Number(r.resolved || 0) / Number(r.count)) * 100) : 0,
      }))
    : CATEGORIES.slice(0, 6).map((cat) => ({
        category: cat,
        count: Number(catMap.get(cat)?.count || 0),
        resolved: 0,
        open: 0,
        highUrgency: 0,
        resolutionRate: 0,
      }));

  const statusRaw = db
    .prepare(
      `SELECT c.status, COUNT(*) AS count FROM complaints c ${whereSql} GROUP BY c.status`
    )
    .all(...params);
  const statusMap = new Map(statusRaw.map((r) => [r.status, Number(r.count)]));
  const statusBreakdown = STATUSES.map((s) => ({
    status: s,
    count: statusMap.get(s) || 0,
  })).filter((s) => s.count > 0 || ['Submitted', 'In Progress', 'Resolved'].includes(s.status));

  const priorityRaw = db
    .prepare(
      `SELECT c.priority, COUNT(*) AS count FROM complaints c ${whereSql} GROUP BY c.priority`
    )
    .all(...params);
  const priorityMap = new Map(priorityRaw.map((r) => [r.priority, Number(r.count)]));
  const priorityBreakdown = PRIORITIES.map((p) => ({
    priority: p,
    count: priorityMap.get(p) || 0,
  }));

  // Monthly trends over the last 6 months (guaranteed continuous months)
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthsList = [];
  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    monthsList.push({
      key,
      label: `${monthNames[d.getMonth()]} '${String(d.getFullYear()).slice(2)}`,
      reported: 0,
      resolved: 0,
      critical: 0,
    });
  }

  const trendReported = db
    .prepare(
      `
      SELECT strftime('%Y-%m', c.created_at) AS ym, COUNT(*) AS count,
             SUM(CASE WHEN c.priority = 'Critical' THEN 1 ELSE 0 END) AS critical
      FROM complaints c
      ${whereSql}
      GROUP BY ym
    `
    )
    .all(...params);

  const trendResolved = db
    .prepare(
      `
      SELECT strftime('%Y-%m', c.resolved_at) AS ym, COUNT(*) AS count
      FROM complaints c
      ${whereSql ? `${whereSql} AND c.resolved_at IS NOT NULL` : 'WHERE c.resolved_at IS NOT NULL'}
      GROUP BY ym
    `
    )
    .all(...params);

  const monthIdx = new Map(monthsList.map((m) => [m.key, m]));
  for (const r of trendReported) {
    if (monthIdx.has(r.ym)) {
      monthIdx.get(r.ym).reported = Number(r.count || 0);
      monthIdx.get(r.ym).critical = Number(r.critical || 0);
    }
  }
  for (const r of trendResolved) {
    if (monthIdx.has(r.ym)) {
      monthIdx.get(r.ym).resolved = Number(r.count || 0);
    }
  }

  const byState = db
    .prepare(
      `
      SELECT
        c.state,
        COUNT(*) AS total,
        SUM(CASE WHEN c.status = 'Resolved' THEN 1 ELSE 0 END) AS resolved,
        SUM(CASE WHEN c.status NOT IN ('Resolved', 'Rejected') THEN 1 ELSE 0 END) AS open,
        SUM(CASE WHEN c.priority = 'Critical' THEN 1 ELSE 0 END) AS critical
      FROM complaints c
      ${whereSql}
      GROUP BY c.state
      ORDER BY total DESC
    `
    )
    .all(...params)
    .map((r) => ({
      state: r.state,
      total: Number(r.total),
      resolved: Number(r.resolved || 0),
      open: Number(r.open || 0),
      critical: Number(r.critical || 0),
      resolutionRate: r.total ? Math.round((Number(r.resolved || 0) / Number(r.total)) * 100) : 0,
    }));

  const byCity = db
    .prepare(
      `
      SELECT
        c.city,
        c.state,
        AVG(c.latitude) AS lat,
        AVG(c.longitude) AS lng,
        COUNT(*) AS total,
        SUM(CASE WHEN c.status = 'Resolved' THEN 1 ELSE 0 END) AS resolved,
        SUM(CASE WHEN c.status NOT IN ('Resolved', 'Rejected') THEN 1 ELSE 0 END) AS open,
        SUM(CASE WHEN c.priority = 'Critical' THEN 1 ELSE 0 END) AS critical,
        SUM(CASE WHEN c.priority = 'High' THEN 1 ELSE 0 END) AS high
      FROM complaints c
      ${whereSql}
      GROUP BY c.city, c.state
      ORDER BY total DESC
    `
    )
    .all(...params)
    .map((r) => ({
      city: r.city,
      state: r.state,
      lat: r.lat != null ? Number(Number(r.lat).toFixed(4)) : null,
      lng: r.lng != null ? Number(Number(r.lng).toFixed(4)) : null,
      total: Number(r.total),
      resolved: Number(r.resolved || 0),
      open: Number(r.open || 0),
      critical: Number(r.critical || 0),
      high: Number(r.high || 0),
      resolutionRate: r.total ? Math.round((Number(r.resolved || 0) / Number(r.total)) * 100) : 0,
    }));

  const byDepartment = db
    .prepare(
      `
      SELECT
        d.id,
        d.code,
        d.name,
        d.sla_hours AS slaHours,
        COUNT(c.id) AS total,
        SUM(CASE WHEN c.status = 'Resolved' THEN 1 ELSE 0 END) AS resolved,
        SUM(CASE WHEN c.status NOT IN ('Resolved', 'Rejected') AND c.id IS NOT NULL THEN 1 ELSE 0 END) AS open,
        AVG(
          CASE WHEN c.resolved_at IS NOT NULL
            THEN (julianday(c.resolved_at) - julianday(c.created_at)) * 24.0
            ELSE NULL
          END
        ) AS avgHours
      FROM departments d
      LEFT JOIN complaints c ON c.department_id = d.id
        ${whereSql ? `AND ${whereSql.replace(/^WHERE\s+/i, '')}` : ''}
      GROUP BY d.id
      ORDER BY total DESC
    `
    )
    .all(...params)
    .map((r) => ({
      id: r.id,
      code: r.code,
      name: r.name,
      slaHours: Number(r.slaHours || 72),
      total: Number(r.total || 0),
      resolved: Number(r.resolved || 0),
      open: Number(r.open || 0),
      avgHours: r.avgHours != null ? Math.round(Number(r.avgHours)) : 0,
      resolutionRate: r.total ? Math.round((Number(r.resolved || 0) / Number(r.total)) * 100) : 0,
    }));

  // Strictly anonymized public recent resolved/activity highlights (NO citizen name, email, phone, or exact private address)
  const publicHighlights = includePiiFreeRecent
    ? db
        .prepare(
          `
          SELECT
            c.ticket_code AS ticketCode,
            c.category,
            c.priority,
            c.status,
            c.city,
            c.state,
            c.locality,
            c.ai_summary AS summary,
            c.created_at AS createdAt,
            c.resolved_at AS resolvedAt,
            d.name AS departmentName
          FROM complaints c
          LEFT JOIN departments d ON d.id = c.department_id
          ${whereSql}
          ORDER BY c.updated_at DESC
          LIMIT 8
        `
        )
        .all(...params)
    : [];

  return {
    kpis: {
      total,
      resolved,
      open: Number(totalsRow?.open || 0),
      pending: Number(totalsRow?.pending || 0),
      inProgress: Number(totalsRow?.inProgress || 0),
      rejected: Number(totalsRow?.rejected || 0),
      criticalTotal: Number(totalsRow?.criticalTotal || 0),
      criticalOpen: Number(totalsRow?.criticalOpen || 0),
      highOpen: Number(totalsRow?.highOpen || 0),
      potentialDuplicates: Number(totalsRow?.potentialDuplicates || 0),
      statesCovered: Number(totalsRow?.statesCovered || 0),
      citiesCovered: Number(totalsRow?.citiesCovered || 0),
      resolutionRate,
      avgResolutionHours: totalsRow?.avgResolutionHours
        ? Math.round(Number(totalsRow.avgResolutionHours))
        : 0,
      thisMonth: Number(momRow?.thisMonth || 0),
      lastMonth: Number(momRow?.lastMonth || 0),
    },
    byCategory,
    statusBreakdown,
    priorityBreakdown,
    monthlyTrends: monthsList,
    byState,
    byCity,
    byDepartment,
    publicHighlights,
  };
}
