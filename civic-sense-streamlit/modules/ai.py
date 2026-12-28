"""AI triage, duplicate detection, summarization, and analytics insights engine.

Uses Google Gemini REST API when GEMINI_API_KEY is configured securely via
Streamlit secrets or environment variables. Automatically falls back to the
transparent rule-based engine and labels every result clearly.
"""

from __future__ import annotations

import json
import math
import re
import sqlite3
from collections import Counter
from datetime import datetime, timezone
from typing import Any

import requests

from modules.config import (
    CATEGORIES,
    CATEGORY_TO_DEPT_CODE,
    PRIORITIES,
    get_gemini_config,
)

STOP_WORDS = {
    "the", "is", "at", "which", "on", "a", "an", "and", "or", "of", "to", "in", "for",
    "with", "by", "from", "as", "that", "this", "it", "be", "are", "was", "were", "been",
    "has", "have", "had", "not", "but", "there", "near", "very", "also", "since", "last",
    "please", "help", "area", "road", "street", "issue", "problem", "complaint", "days",
    "day", "week", "weeks", "month", "months", "people", "many", "more", "due", "causing",
    "our", "their", "they", "them", "can", "will", "would", "should", "need", "urgent",
    "needs", "facing", "around", "opposite", "behind", "front", "side", "zone", "ward",
}

CATEGORY_RULES: dict[str, list[tuple[str, int]]] = {
    "Roads & Potholes": [
        ("pothole", 5), ("crater", 5), ("asphalt", 4), ("tarmac", 4), ("speed breaker", 4),
        ("road damage", 5), ("broken road", 5), ("cave in", 5), ("caved in", 5), ("sinkhole", 6),
        ("footpath", 3), ("sidewalk", 3), ("pavement", 3), ("manhole", 4), ("open manhole", 6),
        ("resurfacing", 4), ("tar", 3), ("gravel", 2), ("divider", 3), ("flyover", 2),
        ("highway", 3), ("road", 2), ("cracks", 3), ("uneven", 3),
    ],
    "Water Supply": [
        ("water supply", 6), ("no water", 6), ("drinking water", 5), ("pipeline", 5),
        ("water leak", 6), ("pipe burst", 6), ("burst pipe", 6), ("contaminated water", 6),
        ("dirty water", 5), ("muddy water", 5), ("low pressure", 4), ("water pressure", 4),
        ("tanker", 4), ("borewell", 4), ("tap", 3), ("jal board", 5), ("water", 2),
        ("valve", 3), ("shortage", 3), ("supply", 2),
    ],
    "Sanitation & Waste": [
        ("garbage", 6), ("trash", 5), ("waste", 4), ("dump", 5), ("dumping", 5), ("litter", 4),
        ("dustbin", 5), ("bin", 3), ("overflowing", 4), ("sewage", 4), ("foul smell", 5),
        ("stink", 4), ("dead animal", 6), ("sweeping", 4), ("sanitation", 5), ("cleanliness", 4),
        ("compost", 3), ("plastic", 3), ("debris", 3), ("collection van", 5), ("uncollected", 5),
        ("open defecation", 5), ("public toilet", 5), ("urinal", 4),
    ],
    "Street Lighting": [
        ("street light", 6), ("streetlight", 6), ("lamp post", 5), ("lamppost", 5),
        ("dark street", 5), ("darkness", 4), ("led light", 5), ("pole light", 5),
        ("flickering", 4), ("not glowing", 5), ("unlit", 5), ("bulb", 3), ("light pole", 5),
        ("pitch dark", 6), ("no lighting", 5), ("streetlamp", 6), ("dark", 2), ("lighting", 4),
    ],
    "Drainage & Flooding": [
        ("drainage", 6), ("drain", 5), ("waterlogging", 6), ("water logging", 6), ("flood", 6),
        ("flooding", 6), ("overflow", 4), ("clogged", 5), ("blocked drain", 6), ("choked", 5),
        ("storm water", 6), ("stormwater", 6), ("sewer", 5), ("nallah", 5), ("nala", 5),
        ("stagnant water", 5), ("rainwater", 4), ("monsoon", 3), ("submerged", 5), ("gutter", 5),
    ],
    "Traffic & Signals": [
        ("traffic signal", 6), ("signal not working", 6), ("red light", 4), ("traffic jam", 5),
        ("congestion", 4), ("zebra crossing", 5), ("signboard", 4), ("wrong side", 4),
        ("illegal parking", 5), ("encroachment", 4), ("junction", 3), ("intersection", 3),
        ("traffic light", 6), ("bottleneck", 4), ("barricade", 3), ("parking", 3), ("traffic", 3),
    ],
    "Electricity & Power": [
        ("power cut", 6), ("blackout", 6), ("transformer", 6), ("voltage", 5), ("fluctuation", 5),
        ("exposed wire", 7), ("live wire", 7), ("dangling wire", 6), ("hanging cable", 5),
        ("sparking", 7), ("short circuit", 7), ("electricity", 5), ("power outage", 6),
        ("electric pole", 6), ("cable", 3), ("feeder", 4), ("substation", 5), ("meter", 2),
    ],
    "Public Safety": [
        ("safety", 4), ("crime", 5), ("stray dog", 6), ("dog bite", 6), ("harassment", 6),
        ("accident", 5), ("unsafe", 5), ("hazard", 5), ("broken railing", 5), ("fallen tree", 5),
        ("collapse", 6), ("weak wall", 5), ("open pit", 6), ("cctv", 4), ("theft", 5),
        ("dangerous", 4), ("fire hazard", 6), ("injury", 5), ("injured", 5),
    ],
    "Parks & Public Spaces": [
        ("park", 5), ("garden", 5), ("playground", 5), ("bench", 4), ("fountain", 4),
        ("jogging track", 5), ("swing", 4), ("overgrown grass", 5), ("bush", 3), ("tree pruning", 5),
        ("lawn", 4), ("public ground", 5), ("community hall", 4), ("bus shelter", 5),
        ("encroached park", 6), ("sports ground", 5), ("pavilion", 3),
    ],
    "Noise & Pollution": [
        ("noise", 6), ("loudspeaker", 6), ("dj", 5), ("decibel", 6), ("smoke", 5),
        ("air pollution", 6), ("dust", 4), ("burning garbage", 6), ("fumes", 5), ("chemical", 5),
        ("factory", 4), ("construction noise", 6), ("pollution", 5), ("smog", 5), ("odour", 4),
        ("honking", 4), ("emission", 5), ("toxic", 6),
    ],
}

PRIORITY_RULES: list[dict[str, Any]] = [
    {
        "weight": 32,
        "terms": [
            "live wire", "exposed wire", "sparking", "short circuit", "open manhole",
            "sinkhole", "collapse", "caved in", "accident", "injured", "injury", "dog bite",
            "contaminated water", "sewage mixing", "toxic", "fire hazard", "dangerous",
            "fallen tree", "electrocuted", "life threatening", "fatal", "flooding", "submerged",
            "burst pipe", "open pit", "chemical leak", "gas leak",
        ],
        "reason": "Direct public safety or health hazard detected",
    },
    {
        "weight": 18,
        "terms": [
            "hospital", "clinic", "school", "college", "university", "primary", "children",
            "elderly", "senior citizen", "metro", "railway", "bus stand", "market", "temple",
            "ambulance", "nursing home", "hostel",
        ],
        "reason": "Located near sensitive infrastructure or vulnerable commuters",
    },
    {
        "weight": 16,
        "terms": [
            "entire", "whole", "hundreds", "thousands", "highway", "main road", "arterial",
            "junction", "expressway", "sector", "ward", "colony", "locality", "multiple",
            "complete blackout", "completely blocked", "severe traffic", "major", "widespread",
        ],
        "reason": "Wide community or major corridor impact indicated",
    },
    {
        "weight": 14,
        "terms": [
            "weeks", "months", "days", "repeatedly", "again", "ignored", "no action",
            "multiple complaints", "since last", "every monsoon", "persistent", "continuous",
            "overdue", "long time", "daily",
        ],
        "reason": "Recurring or unresolved chronic issue",
    },
    {
        "weight": 10,
        "terms": [
            "rain", "monsoon", "storm", "waterlogging", "drain", "mosquito", "dengue",
            "malaria", "heatwave", "night", "pitch dark", "visibility",
        ],
        "reason": "Environmental or seasonal risk amplifies urgency",
    },
]


def get_ai_status() -> dict[str, Any]:
    """Return active AI mode metadata without ever exposing the API key."""
    api_key, model = get_gemini_config()
    configured = bool(api_key)
    return {
        "geminiConfigured": configured,
        "provider": "gemini" if configured else "rule-based",
        "modeLabel": "Gemini AI" if configured else "Rule-Based Fallback",
        "model": model if configured else "civicsense-rules-v2",
    }


def _make_ai_meta(provider: str, fallback_reason: str | None = None) -> dict[str, Any]:
    _, model = get_gemini_config()
    meta: dict[str, Any] = {
        "provider": provider,
        "modeLabel": "Gemini AI" if provider == "gemini" else "Rule-Based Fallback",
        "model": model if provider == "gemini" else "civicsense-rules-v2",
        "generatedAt": datetime.now(timezone.utc).isoformat(),
    }
    if fallback_reason:
        meta["fallbackReason"] = fallback_reason
    return meta


def _call_gemini_json(prompt: str) -> dict[str, Any]:
    api_key, model = get_gemini_config()
    if not api_key:
        raise RuntimeError("GEMINI_API_KEY not configured")
    url = (
        f"https://generativelanguage.googleapis.com/v1beta/models/"
        f"{model}:generateContent?key={api_key}"
    )
    resp = requests.post(
        url,
        headers={"Content-Type": "application/json"},
        json={
            "contents": [{"parts": [{"text": prompt}]}],
            "generationConfig": {
                "temperature": 0.2,
                "responseMimeType": "application/json",
            },
        },
        timeout=10,
    )
    if resp.status_code != 200:
        raise RuntimeError(f"Gemini API HTTP {resp.status_code}")
    data = resp.json()
    text = data.get("candidates", [{}])[0].get("content", {}).get("parts", [{}])[0].get("text", "")
    if not text:
        raise RuntimeError("Empty Gemini response")
    cleaned = re.sub(r"^```json\s*|\s*```$", "", text.strip(), flags=re.IGNORECASE)
    return json.loads(cleaned)


def build_concise_summary(title: str, description: str, category: str, priority: str) -> str:
    """Create a concise one-line complaint summary."""
    clean_title = (title or "").strip().rstrip(".")
    clean_desc = re.sub(r"\s+", " ", (description or "").strip())
    if not clean_desc:
        return f"{priority}-priority {category.lower()} issue reported: {clean_title or 'unspecified location'}."
    first_sentence = re.split(r"(?<=[.!?])\s+", clean_desc)[0] or clean_desc
    trimmed = first_sentence[:132].strip() + "..." if len(first_sentence) > 135 else first_sentence
    return f"{clean_title} — {trimmed}" if clean_title else trimmed


def classify_rule_based(title: str = "", description: str = "", user_category: str = "") -> dict[str, Any]:
    """Deterministic explainable classification and priority scorer."""
    combined = f"{title} {description}".lower()
    scores: list[dict[str, Any]] = []

    for cat, kw_list in CATEGORY_RULES.items():
        score = 0
        matched: list[str] = []
        for term, weight in kw_list:
            if term in combined:
                score += weight
                matched.append(term)
        if score > 0:
            scores.append({"category": cat, "score": score, "matchedKeywords": matched})

    scores.sort(key=lambda s: s["score"], reverse=True)
    best = scores[0] if scores else None
    total_score = sum(s["score"] for s in scores) or 1
    fallback_cat = user_category if user_category in CATEGORIES else "Roads & Potholes"
    suggested_category = best["category"] if best else fallback_cat
    confidence = (
        min(96, max(48, round((best["score"] / total_score) * 100 + min(25, best["score"] * 2))))
        if best
        else 38
    )

    priority_score = 24
    factors: list[dict[str, Any]] = [
        {
            "label": "Baseline civic report score",
            "impact": 24,
            "reason": "Standard initial triage weight for a verified public report",
        }
    ]

    for rule in PRIORITY_RULES:
        hits = [t for t in rule["terms"] if t in combined]
        if hits:
            scaled = min(rule["weight"] + 6, rule["weight"] + min(6, (len(hits) - 1) * 3))
            priority_score += scaled
            quoted = ", ".join(f'"{h}"' for h in hits[:3])
            factors.append(
                {
                    "label": rule["reason"],
                    "impact": scaled,
                    "reason": f"Matched: {quoted}",
                }
            )

    if suggested_category in {"Electricity & Power", "Drainage & Flooding", "Public Safety"}:
        priority_score += 6
        factors.append(
            {
                "label": "High-risk infrastructure domain",
                "impact": 6,
                "reason": f"{suggested_category} incidents carry elevated escalation risk",
            }
        )

    priority_score = min(99, max(15, priority_score))
    if priority_score >= 76:
        priority = "Critical"
        urgency_tone = "Immediate Dispatch Recommended"
        sla_hours = 12
    elif priority_score >= 56:
        priority = "High"
        urgency_tone = "Priority Field Inspection"
        sla_hours = 24
    elif priority_score >= 36:
        priority = "Medium"
        urgency_tone = "Scheduled Municipal Action"
        sla_hours = 72
    else:
        priority = "Low"
        urgency_tone = "Routine Maintenance Queue"
        sla_hours = 120

    sentiment = (
        "Urgent / Distressed"
        if priority_score >= 70
        else "Concerned"
        if priority_score >= 45
        else "Informational"
    )

    return {
        "suggestedCategory": suggested_category,
        "confidence": confidence,
        "alternateCategories": [
            {"category": s["category"], "confidence": round((s["score"] / total_score) * 100)}
            for s in scores[1:3]
        ],
        "priority": priority,
        "priorityScore": priority_score,
        "priorityFactors": factors,
        "recommendedDeptCode": CATEGORY_TO_DEPT_CODE.get(suggested_category, "PWD"),
        "urgencyTone": urgency_tone,
        "summary": build_concise_summary(title, description, suggested_category, priority),
        "keywords": (best["matchedKeywords"][:5] if best else []),
        "sentiment": sentiment,
        "estimatedSlaHours": sla_hours,
        "aiMeta": _make_ai_meta("rule-based"),
    }


def analyze_complaint(
    title: str,
    description: str,
    category: str = "",
    city: str = "",
    state: str = "",
    locality: str = "",
) -> dict[str, Any]:
    """Analyze a complaint using Gemini API if available, otherwise Rule-Based Fallback."""
    fallback = classify_rule_based(title, description, category)
    api_key, _ = get_gemini_config()
    if not api_key:
        return fallback

    try:
        loc_str = f"{locality}, {city}, {state}".strip(", ")
        prompt = f"""You are CivicSense AI, an Indian municipal civic issue triage engine.
Analyze the following citizen complaint and return STRICT JSON matching this exact structure:
{{
  "suggestedCategory": one of {json.dumps(CATEGORIES)},
  "confidence": integer 0-100,
  "priority": one of {json.dumps(PRIORITIES)},
  "priorityScore": integer 0-100,
  "priorityFactors": [{{"label": "string", "impact": integer, "reason": "string"}}],
  "summary": "single concise sentence under 160 chars",
  "keywords": ["up to 5 short keywords"],
  "sentiment": "Urgent / Distressed" | "Concerned" | "Informational",
  "urgencyTone": "short action label",
  "estimatedSlaHours": integer
}}

Complaint:
- Title: {title}
- Description: {description}
- User selected category: {category or 'None'}
- Location: {loc_str}
"""
        result = _call_gemini_json(prompt)
        suggested_cat = (
            result.get("suggestedCategory")
            if result.get("suggestedCategory") in CATEGORIES
            else fallback["suggestedCategory"]
        )
        priority = (
            result.get("priority")
            if result.get("priority") in PRIORITIES
            else fallback["priority"]
        )
        raw_factors = result.get("priorityFactors")
        factors = (
            [
                {
                    "label": str(f.get("label", "Risk factor"))[:80],
                    "impact": int(f.get("impact", 10)),
                    "reason": str(f.get("reason", ""))[:140],
                }
                for f in raw_factors[:5]
                if isinstance(f, dict)
            ]
            if isinstance(raw_factors, list) and raw_factors
            else fallback["priorityFactors"]
        )
        return {
            **fallback,
            "suggestedCategory": suggested_cat,
            "confidence": min(99, max(40, int(result.get("confidence", fallback["confidence"])))),
            "priority": priority,
            "priorityScore": min(100, max(1, int(result.get("priorityScore", fallback["priorityScore"])))),
            "priorityFactors": factors,
            "recommendedDeptCode": CATEGORY_TO_DEPT_CODE.get(suggested_cat, fallback["recommendedDeptCode"]),
            "urgencyTone": str(result.get("urgencyTone") or fallback["urgencyTone"])[:60],
            "summary": str(result.get("summary") or fallback["summary"])[:220],
            "keywords": [str(k) for k in result.get("keywords", fallback["keywords"])[:5]],
            "sentiment": str(result.get("sentiment") or fallback["sentiment"]),
            "estimatedSlaHours": int(result.get("estimatedSlaHours") or fallback["estimatedSlaHours"]),
            "aiMeta": _make_ai_meta("gemini"),
        }
    except Exception as exc:
        return {**fallback, "aiMeta": _make_ai_meta("rule-based", str(exc)[:120])}


def _tokenize(text: str) -> list[str]:
    clean = re.sub(r"[^a-z0-9\s]", " ", (text or "").lower())
    tokens = []
    for word in clean.split():
        if len(word) >= 3 and word not in STOP_WORDS:
            tokens.append(re.sub(r"(ing|ed|es|s)$", "", word))
    return tokens


def _jaccard(tokens_a: list[str], tokens_b: list[str]) -> float:
    sa, sb = set(tokens_a), set(tokens_b)
    if not sa or not sb:
        return 0.0
    union = sa | sb
    return len(sa & sb) / len(union) if union else 0.0


def _cosine(tokens_a: list[str], tokens_b: list[str]) -> float:
    if not tokens_a or not tokens_b:
        return 0.0
    fa, fb = Counter(tokens_a), Counter(tokens_b)
    dot = sum(val * fb.get(k, 0) for k, val in fa.items())
    mag_a = math.sqrt(sum(v * v for v in fa.values()))
    mag_b = math.sqrt(sum(v * v for v in fb.values()))
    denom = mag_a * mag_b
    return dot / denom if denom else 0.0


def _haversine_km(
    lat1: float | None, lon1: float | None, lat2: float | None, lon2: float | None
) -> float | None:
    if None in (lat1, lon1, lat2, lon2):
        return None
    try:
        la1, lo1, la2, lo2 = float(lat1), float(lon1), float(lat2), float(lon2)
    except (TypeError, ValueError):
        return None
    r = 6371.0
    dlat = math.radians(la2 - la1)
    dlon = math.radians(lo2 - lo1)
    a = (
        math.sin(dlat / 2) ** 2
        + math.cos(math.radians(la1)) * math.cos(math.radians(la2)) * math.sin(dlon / 2) ** 2
    )
    return r * 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))


def detect_duplicates(
    conn: sqlite3.Connection,
    draft: dict[str, Any],
    exclude_id: int | None = None,
) -> dict[str, Any]:
    """Detect nearby potentially duplicate complaints using text similarity and geo distance."""
    title = str(draft.get("title") or "")
    description = str(draft.get("description") or "")
    category = str(draft.get("category") or "")
    city = str(draft.get("city") or "")
    state = str(draft.get("state") or "")
    locality = str(draft.get("locality") or "")
    lat = draft.get("latitude")
    lng = draft.get("longitude")

    draft_tokens = _tokenize(f"{title} {description} {locality}")
    if not draft_tokens and not city:
        return {"matches": [], "aiMeta": _make_ai_meta("rule-based")}

    sql = """
        SELECT id, ticket_code, title, description, category, status, priority,
               state, city, locality, latitude, longitude, ai_summary, created_at
        FROM complaints
        WHERE status != 'Rejected'
    """
    params: list[Any] = []
    if exclude_id is not None:
        sql += " AND id != ?"
        params.append(int(exclude_id))
    if city:
        sql += " AND (LOWER(city) = LOWER(?) OR LOWER(state) = LOWER(?))"
        params.extend([city, state])
    sql += " ORDER BY created_at DESC LIMIT 150"

    candidates = conn.execute(sql, params).fetchall()
    now_ts = datetime.now(timezone.utc).timestamp()
    matches: list[dict[str, Any]] = []

    for c in candidates:
        c_tokens = _tokenize(f"{c['title']} {c['description']} {c['locality'] or ''}")
        jac = _jaccard(draft_tokens, c_tokens)
        cos = _cosine(draft_tokens, c_tokens)
        total = (jac * 0.45 + cos * 0.55) * 62
        reasons: list[str] = []

        if cos >= 0.28 or jac >= 0.2:
            reasons.append(f"{round(max(cos, jac) * 100)}% keyword overlap")

        same_cat = bool(category) and c["category"].lower() == category.lower()
        if same_cat:
            total += 16
            reasons.append("Same category")

        same_city = bool(city) and c["city"].lower() == city.lower()
        if same_city:
            total += 10

        c_loc = (c["locality"] or "").lower()
        same_loc = bool(locality and c_loc and (c_loc in locality.lower() or locality.lower() in c_loc))
        if same_loc:
            total += 14
            reasons.append(f"Same locality ({c['locality']})")

        dist_km = _haversine_km(lat, lng, c["latitude"], c["longitude"])
        if dist_km is not None and dist_km <= 2.5:
            total += 12
            reasons.append(f"{dist_km:.1f} km apart")
        elif dist_km is not None and dist_km <= 8 and same_city:
            total += 6

        try:
            created_dt = datetime.fromisoformat(str(c["created_at"]).replace("Z", "+00:00"))
            if created_dt.tzinfo is None:
                created_dt = created_dt.replace(tzinfo=timezone.utc)
            age_days = (now_ts - created_dt.timestamp()) / 86400.0
            if age_days <= 21:
                total += 5
                if age_days <= 7:
                    reasons.append("Reported this week")
        except Exception:
            pass

        similarity = min(98, round(total))
        if similarity >= 44 and (cos >= 0.14 or jac >= 0.12 or (same_cat and same_loc)):
            matches.append(
                {
                    "id": c["id"],
                    "ticketCode": c["ticket_code"],
                    "title": c["title"],
                    "category": c["category"],
                    "status": c["status"],
                    "priority": c["priority"],
                    "city": c["city"],
                    "state": c["state"],
                    "locality": c["locality"],
                    "summary": c["ai_summary"]
                    or build_concise_summary(c["title"], c["description"], c["category"], c["priority"]),
                    "similarity": similarity,
                    "reasons": reasons[:4],
                    "createdAt": c["created_at"],
                }
            )

    matches.sort(key=lambda m: m["similarity"], reverse=True)
    return {"matches": matches[:4], "aiMeta": _make_ai_meta("rule-based")}


def build_rule_based_insights(analytics: dict[str, Any]) -> dict[str, Any]:
    """Generate explainable executive insights from aggregated analytics (zero PII)."""
    kpis = analytics["kpis"]
    by_cat = analytics["byCategory"]
    by_city = analytics["byCity"]
    by_dept = analytics["byDepartment"]
    trends = analytics["monthlyTrends"]
    insights: list[dict[str, str]] = []

    rate = kpis["resolutionRate"]
    insights.append(
        {
            "id": "resolution-health",
            "severity": "positive" if rate >= 60 else "warning" if rate >= 40 else "critical",
            "tag": "Performance",
            "title": (
                f"Strong resolution rate at {rate}% across active regions"
                if rate >= 60
                else f"Resolution rate at {rate}% trails the 65% target SLA"
            ),
            "detail": (
                f"Out of {kpis['total']} total citizen reports, {kpis['resolved']} are resolved "
                f"and {kpis['open']} remain active (average turnaround: {kpis['avgResolutionHours']} hrs)."
            ),
            "recommendation": (
                "Scale best-practice dispatch playbooks from top-performing departments to lagging wards."
                if rate >= 60
                else "Prioritize aging 'Assigned' and 'In Progress' tickets older than 72 hours with weekly SLA escalations."
            ),
            "metric": f"{rate}% resolved",
        }
    )

    if by_city:
        top = by_city[0]
        share = round((top["total"] / kpis["total"]) * 100) if kpis["total"] else 0
        insights.append(
            {
                "id": "hotspot-city",
                "severity": "critical" if top["critical"] > 2 else "info",
                "tag": "Geographic Hotspot",
                "title": f"{top['city']} ({top['state']}) leads complaint volume",
                "detail": (
                    f"{top['city']} accounts for {top['total']} reports ({share}% of national volume), "
                    f"including {top['critical']} critical and {top['open']} open tickets."
                ),
                "recommendation": (
                    f"Deploy a dedicated rapid-response squad in {top['city']} focused on its dominant civic category."
                ),
                "metric": f"{top['total']} tickets",
            }
        )

    if by_cat:
        top_cat = by_cat[0]
        share = round((top_cat["count"] / kpis["total"]) * 100) if kpis["total"] else 0
        closure = round((top_cat["resolved"] / top_cat["count"]) * 100) if top_cat["count"] else 0
        insights.append(
            {
                "id": "category-surge",
                "severity": "warning",
                "tag": "Category Demand",
                "title": f"{top_cat['category']} represents {share}% of all reported issues",
                "detail": f"{top_cat['count']} cases logged nationwide with {top_cat['resolved']} resolved ({closure}% closure rate).",
                "recommendation": f"Shift preventive maintenance budgets toward {top_cat['category']} and bundle nearby ward inspections.",
                "metric": f"{top_cat['count']} cases",
            }
        )

    if kpis["criticalOpen"] > 0:
        insights.append(
            {
                "id": "critical-queue",
                "severity": "critical" if kpis["criticalOpen"] >= 5 else "warning",
                "tag": "SLA Risk",
                "title": f"{kpis['criticalOpen']} critical-priority issues remain unresolved",
                "detail": "Critical tickets involve potential public safety hazards, live electrical faults, water contamination, or severe road collapses.",
                "recommendation": "Trigger immediate 12-hour field verification and escalate overdue critical tickets to zonal commissioners.",
                "metric": f"{kpis['criticalOpen']} critical open",
            }
        )

    eligible_depts = sorted(
        [d for d in by_dept if d["total"] >= 2],
        key=lambda d: d["resolutionRate"],
        reverse=True,
    )
    if len(eligible_depts) > 1:
        best_d, slow_d = eligible_depts[0], eligible_depts[-1]
        if best_d["name"] != slow_d["name"]:
            gap = max(0, best_d["resolutionRate"] - slow_d["resolutionRate"])
            insights.append(
                {
                    "id": "dept-benchmark",
                    "severity": "info",
                    "tag": "Department SLA",
                    "title": f"{best_d['name']} outperforms {slow_d['name']} by {gap} pts",
                    "detail": f"{best_d['name']} closes {best_d['resolutionRate']}% of tickets, while {slow_d['name']} stands at {slow_d['resolutionRate']}%.",
                    "recommendation": f"Rebalance field crew capacity toward {slow_d['name']} and consolidate duplicate tickets before dispatch.",
                    "metric": f"{slow_d['resolutionRate']}% vs {best_d['resolutionRate']}%",
                }
            )

    if len(trends) >= 2:
        last, prev = trends[-1], trends[-2]
        diff = last["reported"] - prev["reported"]
        pct = round((diff / prev["reported"]) * 100) if prev["reported"] else 0
        insights.append(
            {
                "id": "trend-momentum",
                "severity": "warning" if diff > 2 else "positive",
                "tag": "Volume Trend",
                "title": (
                    f"Monthly submissions rose {abs(pct)}% in {last['label']}"
                    if diff > 0
                    else f"Monthly submissions eased {abs(pct)}% in {last['label']}"
                    if diff < 0
                    else f"Monthly submissions held steady in {last['label']}"
                ),
                "detail": f"{last['reported']} new reports and {last['resolved']} closures in {last['label']} vs {prev['reported']} reports in {prev['label']}.",
                "recommendation": (
                    "Monitor surging categories closely and pre-screen duplicates during peak inflow."
                    if diff > 0
                    else "Capitalize on calmer intake to clear legacy backlog tickets across high-density states."
                ),
                "metric": f"{'+' if diff >= 0 else ''}{pct}% MoM",
            }
        )

    if kpis["potentialDuplicates"] > 0:
        insights.append(
            {
                "id": "duplicate-efficiency",
                "severity": "info",
                "tag": "AI Efficiency",
                "title": f"{kpis['potentialDuplicates']} linked duplicate reports consolidated",
                "detail": "AI duplicate detection prevented redundant field dispatches by clustering closely matching civic issues.",
                "recommendation": "Keep auto-linking reminders active on citizen submission forms to keep crew routing lean.",
                "metric": f"{kpis['potentialDuplicates']} linked",
            }
        )

    top_cat_clause = f", led by {by_cat[0]['category']}" if by_cat else ""
    summary = (
        f"Across {kpis['statesCovered']} Indian states and {kpis['citiesCovered']} cities, "
        f"CivicSense AI tracks {kpis['total']} civic complaints with a {kpis['resolutionRate']}% "
        f"resolution rate. {kpis['criticalOpen']} critical issues currently require immediate "
        f"attention{top_cat_clause}."
    )
    return {
        "executiveSummary": summary,
        "insights": insights[:6],
        "aiMeta": _make_ai_meta("rule-based"),
    }


def generate_analytics_insights(analytics: dict[str, Any]) -> dict[str, Any]:
    """Generate executive insights via Gemini API or transparent Rule-Based Fallback."""
    fallback = build_rule_based_insights(analytics)
    api_key, _ = get_gemini_config()
    if not api_key:
        return fallback

    try:
        compact = {
            "kpis": analytics["kpis"],
            "topCategories": analytics["byCategory"][:6],
            "topCities": analytics["byCity"][:6],
            "topStates": analytics["byState"][:6],
            "departments": analytics["byDepartment"][:8],
            "monthlyTrends": analytics["monthlyTrends"],
            "priorityBreakdown": analytics["priorityBreakdown"],
        }
        prompt = f"""You are a senior civic data analyst for India's CivicSense AI platform.
Based strictly on this aggregated analytics snapshot (no personal data), generate an executive summary and 5 actionable insights.
Return STRICT JSON:
{{
  "executiveSummary": "2 crisp sentences summarizing overall performance and top priority",
  "insights": [
    {{
      "id": "slug",
      "severity": "positive" | "warning" | "critical" | "info",
      "tag": "2-word label",
      "title": "concise insight headline",
      "detail": "1-2 sentences grounded in exact numbers from the snapshot",
      "recommendation": "concrete operational action for municipal administrators",
      "metric": "short metric chip e.g. 64% resolved"
    }}
  ]
}}

Snapshot:
{json.dumps(compact)}"""
        parsed = _call_gemini_json(prompt)
        if not parsed.get("executiveSummary") or not isinstance(parsed.get("insights"), list):
            raise RuntimeError("Incomplete Gemini insights structure")
        allowed_sev = {"positive", "warning", "critical", "info"}
        clean_insights = [
            {
                "id": str(item.get("id", f"insight-{idx}")),
                "severity": item.get("severity") if item.get("severity") in allowed_sev else "info",
                "tag": str(item.get("tag", "Insight")),
                "title": str(item.get("title", "Operational Insight")),
                "detail": str(item.get("detail", "")),
                "recommendation": str(item.get("recommendation", "")),
                "metric": str(item.get("metric", "")),
            }
            for idx, item in enumerate(parsed["insights"][:6])
            if isinstance(item, dict)
        ]
        if not clean_insights:
            raise RuntimeError("No valid insights returned")
        return {
            "executiveSummary": str(parsed["executiveSummary"]),
            "insights": clean_insights,
            "aiMeta": _make_ai_meta("gemini"),
        }
    except Exception as exc:
        return {**fallback, "aiMeta": _make_ai_meta("rule-based", str(exc)[:120])}
