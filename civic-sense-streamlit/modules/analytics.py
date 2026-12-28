"""SQL aggregations for Public (strictly PII-free), Admin, and Citizen analytics."""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

from modules.config import CATEGORIES, PRIORITIES, STATUSES
from modules.db import get_connection


def _build_where(filters: dict[str, Any] | None = None) -> tuple[str, list[Any]]:
    f = filters or {}
    where: list[str] = []
    params: list[Any] = []
    for col, key in [
        ("c.state", "state"),
        ("c.city", "city"),
        ("c.category", "category"),
        ("c.status", "status"),
        ("c.priority", "priority"),
    ]:
        val = f.get(key)
        if val and val != "All":
            where.append(f"{col} = ?")
            params.append(str(val))
    days = f.get("days")
    if days and str(days).isdigit() and int(days) > 0:
        where.append("c.created_at >= datetime('now', ?)")
        params.append(f"-{int(days)} days")
    sql = f"WHERE {' AND '.join(where)}" if where else ""
    return sql, params


def compute_analytics(
    filters: dict[str, Any] | None = None,
    include_pii_free_recent: bool = True,
) -> dict[str, Any]:
    """Compute aggregated KPIs, trends, category/status/priority breakdowns, state/city & department SLA metrics."""
    where_sql, params = _build_where(filters)
    conn = get_connection()
    try:
        totals = conn.execute(
            f"""
            SELECT
              COUNT(*) AS total,
              SUM(CASE WHEN c.status = 'Resolved' THEN 1 ELSE 0 END) AS resolved,
              SUM(CASE WHEN c.status IN ('Submitted', 'Under Review', 'Assigned', 'In Progress') THEN 1 ELSE 0 END) AS open_count,
              SUM(CASE WHEN c.status IN ('Submitted', 'Under Review') THEN 1 ELSE 0 END) AS pending,
              SUM(CASE WHEN c.status IN ('Assigned', 'In Progress') THEN 1 ELSE 0 END) AS in_progress,
              SUM(CASE WHEN c.status = 'Rejected' THEN 1 ELSE 0 END) AS rejected,
              SUM(CASE WHEN c.priority = 'Critical' THEN 1 ELSE 0 END) AS critical_total,
              SUM(CASE WHEN c.priority = 'Critical' AND c.status NOT IN ('Resolved', 'Rejected') THEN 1 ELSE 0 END) AS critical_open,
              SUM(CASE WHEN c.priority = 'High' AND c.status NOT IN ('Resolved', 'Rejected') THEN 1 ELSE 0 END) AS high_open,
              SUM(CASE WHEN c.duplicate_of_id IS NOT NULL THEN 1 ELSE 0 END) AS potential_duplicates,
              COUNT(DISTINCT c.state) AS states_covered,
              COUNT(DISTINCT c.city) AS cities_covered,
              AVG(
                CASE WHEN c.resolved_at IS NOT NULL
                  THEN (julianday(c.resolved_at) - julianday(c.created_at)) * 24.0
                  ELSE NULL
                END
              ) AS avg_res_hours
            FROM complaints c
            {where_sql}
            """,
            params,
        ).fetchone()

        total = int(totals["total"] or 0)
        resolved = int(totals["resolved"] or 0)
        resolution_rate = round((resolved / total) * 100) if total else 0

        mom = conn.execute(
            f"""
            SELECT
              SUM(CASE WHEN strftime('%Y-%m', c.created_at) = strftime('%Y-%m', 'now') THEN 1 ELSE 0 END) AS this_month,
              SUM(CASE WHEN strftime('%Y-%m', c.created_at) = strftime('%Y-%m', 'now', '-1 month') THEN 1 ELSE 0 END) AS last_month
            FROM complaints c
            {where_sql}
            """,
            params,
        ).fetchone()

        cat_rows = conn.execute(
            f"""
            SELECT c.category, COUNT(*) AS count,
                   SUM(CASE WHEN c.status = 'Resolved' THEN 1 ELSE 0 END) AS resolved,
                   SUM(CASE WHEN c.priority IN ('Critical', 'High') THEN 1 ELSE 0 END) AS high_urgency
            FROM complaints c
            {where_sql}
            GROUP BY c.category
            ORDER BY count DESC
            """,
            params,
        ).fetchall()
        by_category = [
            {
                "category": r["category"],
                "count": int(r["count"]),
                "resolved": int(r["resolved"] or 0),
                "open": int(r["count"]) - int(r["resolved"] or 0),
                "highUrgency": int(r["high_urgency"] or 0),
                "resolutionRate": round((int(r["resolved"] or 0) / int(r["count"])) * 100) if r["count"] else 0,
            }
            for r in cat_rows
        ] or [
            {"category": cat, "count": 0, "resolved": 0, "open": 0, "highUrgency": 0, "resolutionRate": 0}
            for cat in CATEGORIES[:6]
        ]

        st_rows = conn.execute(
            f"SELECT c.status, COUNT(*) AS count FROM complaints c {where_sql} GROUP BY c.status",
            params,
        ).fetchall()
        st_map = {r["status"]: int(r["count"]) for r in st_rows}
        status_breakdown = [
            {"status": s, "count": st_map.get(s, 0)}
            for s in STATUSES
            if st_map.get(s, 0) > 0 or s in {"Submitted", "In Progress", "Resolved"}
        ]

        pr_rows = conn.execute(
            f"SELECT c.priority, COUNT(*) AS count FROM complaints c {where_sql} GROUP BY c.priority",
            params,
        ).fetchall()
        pr_map = {r["priority"]: int(r["count"]) for r in pr_rows}
        priority_breakdown = [{"priority": p, "count": pr_map.get(p, 0)} for p in PRIORITIES]

        month_names = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
        now = datetime.now(timezone.utc)
        months: list[dict[str, Any]] = []
        for offset in range(5, -1, -1):
            yr = now.year
            mo = now.month - offset
            while mo <= 0:
                mo += 12
                yr -= 1
            key = f"{yr:04d}-{mo:02d}"
            months.append(
                {
                    "key": key,
                    "label": f"{month_names[mo - 1]} '{str(yr)[-2:]}",
                    "reported": 0,
                    "resolved": 0,
                    "critical": 0,
                }
            )
        month_idx = {m["key"]: m for m in months}

        rep_rows = conn.execute(
            f"""
            SELECT strftime('%Y-%m', c.created_at) AS ym, COUNT(*) AS count,
                   SUM(CASE WHEN c.priority = 'Critical' THEN 1 ELSE 0 END) AS critical
            FROM complaints c
            {where_sql}
            GROUP BY ym
            """,
            params,
        ).fetchall()
        for r in rep_rows:
            if r["ym"] in month_idx:
                month_idx[r["ym"]]["reported"] = int(r["count"] or 0)
                month_idx[r["ym"]]["critical"] = int(r["critical"] or 0)

        res_where = f"{where_sql} AND c.resolved_at IS NOT NULL" if where_sql else "WHERE c.resolved_at IS NOT NULL"
        res_rows = conn.execute(
            f"""
            SELECT strftime('%Y-%m', c.resolved_at) AS ym, COUNT(*) AS count
            FROM complaints c
            {res_where}
            GROUP BY ym
            """,
            params,
        ).fetchall()
        for r in res_rows:
            if r["ym"] in month_idx:
                month_idx[r["ym"]]["resolved"] = int(r["count"] or 0)

        state_rows = conn.execute(
            f"""
            SELECT c.state, COUNT(*) AS total,
                   SUM(CASE WHEN c.status = 'Resolved' THEN 1 ELSE 0 END) AS resolved,
                   SUM(CASE WHEN c.status NOT IN ('Resolved', 'Rejected') THEN 1 ELSE 0 END) AS open_count,
                   SUM(CASE WHEN c.priority = 'Critical' THEN 1 ELSE 0 END) AS critical
            FROM complaints c
            {where_sql}
            GROUP BY c.state
            ORDER BY total DESC
            """,
            params,
        ).fetchall()
        by_state = [
            {
                "state": r["state"],
                "total": int(r["total"]),
                "resolved": int(r["resolved"] or 0),
                "open": int(r["open_count"] or 0),
                "critical": int(r["critical"] or 0),
                "resolutionRate": round((int(r["resolved"] or 0) / int(r["total"])) * 100) if r["total"] else 0,
            }
            for r in state_rows
        ]

        city_rows = conn.execute(
            f"""
            SELECT c.city, c.state, AVG(c.latitude) AS lat, AVG(c.longitude) AS lng,
                   COUNT(*) AS total,
                   SUM(CASE WHEN c.status = 'Resolved' THEN 1 ELSE 0 END) AS resolved,
                   SUM(CASE WHEN c.status NOT IN ('Resolved', 'Rejected') THEN 1 ELSE 0 END) AS open_count,
                   SUM(CASE WHEN c.priority = 'Critical' THEN 1 ELSE 0 END) AS critical,
                   SUM(CASE WHEN c.priority = 'High' THEN 1 ELSE 0 END) AS high
            FROM complaints c
            {where_sql}
            GROUP BY c.city, c.state
            ORDER BY total DESC
            """,
            params,
        ).fetchall()
        by_city = [
            {
                "city": r["city"],
                "state": r["state"],
                "lat": round(float(r["lat"]), 4) if r["lat"] is not None else None,
                "lng": round(float(r["lng"]), 4) if r["lng"] is not None else None,
                "total": int(r["total"]),
                "resolved": int(r["resolved"] or 0),
                "open": int(r["open_count"] or 0),
                "critical": int(r["critical"] or 0),
                "high": int(r["high"] or 0),
                "resolutionRate": round((int(r["resolved"] or 0) / int(r["total"])) * 100) if r["total"] else 0,
            }
            for r in city_rows
        ]

        dept_join_filter = f"AND {where_sql[6:]}" if where_sql else ""
        dept_rows = conn.execute(
            f"""
            SELECT d.id, d.code, d.name, d.sla_hours,
                   COUNT(c.id) AS total,
                   SUM(CASE WHEN c.status = 'Resolved' THEN 1 ELSE 0 END) AS resolved,
                   SUM(CASE WHEN c.status NOT IN ('Resolved', 'Rejected') AND c.id IS NOT NULL THEN 1 ELSE 0 END) AS open_count,
                   AVG(
                     CASE WHEN c.resolved_at IS NOT NULL
                       THEN (julianday(c.resolved_at) - julianday(c.created_at)) * 24.0
                       ELSE NULL
                     END
                   ) AS avg_hours
            FROM departments d
            LEFT JOIN complaints c ON c.department_id = d.id {dept_join_filter}
            GROUP BY d.id
            ORDER BY total DESC
            """,
            params,
        ).fetchall()
        by_department = [
            {
                "id": r["id"],
                "code": r["code"],
                "name": r["name"],
                "slaHours": int(r["sla_hours"] or 72),
                "total": int(r["total"] or 0),
                "resolved": int(r["resolved"] or 0),
                "open": int(r["open_count"] or 0),
                "avgHours": round(float(r["avg_hours"])) if r["avg_hours"] is not None else 0,
                "resolutionRate": round((int(r["resolved"] or 0) / int(r["total"])) * 100) if r["total"] else 0,
            }
            for r in dept_rows
        ]

        # Strictly anonymized highlights — ZERO citizen PII
        public_highlights: list[dict[str, Any]] = []
        if include_pii_free_recent:
            hl_rows = conn.execute(
                f"""
                SELECT c.ticket_code, c.category, c.priority, c.status, c.city, c.state,
                       c.locality, c.ai_summary, c.created_at, c.resolved_at, d.name AS dept_name
                FROM complaints c
                LEFT JOIN departments d ON d.id = c.department_id
                {where_sql}
                ORDER BY c.updated_at DESC
                LIMIT 8
                """,
                params,
            ).fetchall()
            public_highlights = [
                {
                    "ticketCode": r["ticket_code"],
                    "category": r["category"],
                    "priority": r["priority"],
                    "status": r["status"],
                    "city": r["city"],
                    "state": r["state"],
                    "locality": r["locality"],
                    "summary": r["ai_summary"],
                    "createdAt": r["created_at"],
                    "resolvedAt": r["resolved_at"],
                    "departmentName": r["dept_name"],
                }
                for r in hl_rows
            ]

        available_states = [
            r["state"] for r in conn.execute("SELECT DISTINCT state FROM complaints ORDER BY state ASC").fetchall()
        ]
        available_cities = [
            {"city": r["city"], "state": r["state"]}
            for r in conn.execute("SELECT DISTINCT city, state FROM complaints ORDER BY city ASC").fetchall()
        ]
        registered_citizens = int(
            conn.execute("SELECT COUNT(*) AS cnt FROM users WHERE role = 'citizen'").fetchone()["cnt"]
        )

        return {
            "kpis": {
                "total": total,
                "resolved": resolved,
                "open": int(totals["open_count"] or 0),
                "pending": int(totals["pending"] or 0),
                "inProgress": int(totals["in_progress"] or 0),
                "rejected": int(totals["rejected"] or 0),
                "criticalTotal": int(totals["critical_total"] or 0),
                "criticalOpen": int(totals["critical_open"] or 0),
                "highOpen": int(totals["high_open"] or 0),
                "potentialDuplicates": int(totals["potential_duplicates"] or 0),
                "statesCovered": int(totals["states_covered"] or 0),
                "citiesCovered": int(totals["cities_covered"] or 0),
                "resolutionRate": resolution_rate,
                "avgResolutionHours": round(float(totals["avg_res_hours"])) if totals["avg_res_hours"] is not None else 0,
                "thisMonth": int(mom["this_month"] or 0),
                "lastMonth": int(mom["last_month"] or 0),
            },
            "byCategory": by_category,
            "statusBreakdown": status_breakdown,
            "priorityBreakdown": priority_breakdown,
            "monthlyTrends": months,
            "byState": by_state,
            "byCity": by_city,
            "byDepartment": by_department,
            "publicHighlights": public_highlights,
            "filtersAvailable": {"states": available_states, "cities": available_cities},
            "meta": {"registeredCitizens": registered_citizens},
        }
    finally:
        conn.close()


def get_citizen_kpis(user_id: int) -> dict[str, Any]:
    """Return summary KPIs strictly for the signed-in citizen."""
    conn = get_connection()
    try:
        row = conn.execute(
            """
            SELECT
              COUNT(*) AS total,
              SUM(CASE WHEN status = 'Resolved' THEN 1 ELSE 0 END) AS resolved,
              SUM(CASE WHEN status IN ('Submitted', 'Under Review') THEN 1 ELSE 0 END) AS pending,
              SUM(CASE WHEN status IN ('Assigned', 'In Progress') THEN 1 ELSE 0 END) AS in_progress,
              SUM(CASE WHEN priority = 'Critical' AND status != 'Resolved' THEN 1 ELSE 0 END) AS critical_open
            FROM complaints
            WHERE citizen_id = ?
            """,
            (int(user_id),),
        ).fetchone()
        total = int(row["total"] or 0)
        resolved = int(row["resolved"] or 0)
        return {
            "total": total,
            "resolved": resolved,
            "pending": int(row["pending"] or 0),
            "inProgress": int(row["in_progress"] or 0),
            "criticalOpen": int(row["critical_open"] or 0),
            "resolutionRate": round((resolved / total) * 100) if total else 0,
        }
    finally:
        conn.close()
