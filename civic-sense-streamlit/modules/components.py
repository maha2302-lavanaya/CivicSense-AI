"""Shared formatting utilities and reusable Streamlit UI panels."""

from __future__ import annotations

import csv
import io
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import streamlit as st

from modules.ai import generate_analytics_insights
from modules.complaints import (
    add_comment,
    get_complaint_detail,
    update_complaint_admin,
    upvote_complaint,
)
from modules.config import PRIORITIES, STATUSES
from modules.styles import ai_badge_html, esc, priority_badge_html, status_badge_html


def format_date(date_str: str | None) -> str:
    if not date_str:
        return "—"
    try:
        dt = datetime.fromisoformat(str(date_str).replace("Z", "+00:00"))
        return dt.strftime("%d %b %Y")
    except Exception:
        return str(date_str)[:10]


def format_datetime(date_str: str | None) -> str:
    if not date_str:
        return "—"
    try:
        dt = datetime.fromisoformat(str(date_str).replace("Z", "+00:00"))
        return dt.strftime("%d %b %Y, %I:%M %p")
    except Exception:
        return str(date_str)[:16]


def format_relative(date_str: str | None) -> str:
    if not date_str:
        return ""
    try:
        dt = datetime.fromisoformat(str(date_str).replace("Z", "+00:00"))
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        secs = max(0, int((datetime.now(timezone.utc) - dt).total_seconds()))
        if secs < 60:
            return "just now"
        if secs < 3600:
            return f"{secs // 60}m ago"
        if secs < 86400:
            return f"{secs // 3600}h ago"
        days = secs // 86400
        return f"{days}d ago" if days < 30 else format_date(date_str)
    except Exception:
        return ""


def format_hours(hours: int | float | None) -> str:
    h = int(round(float(hours or 0)))
    if h <= 0:
        return "—"
    if h < 24:
        return f"{h}h"
    days, rem = divmod(h, 24)
    return f"{days}d {rem}h" if rem else f"{days}d"


def complaints_to_csv_bytes(complaints: list[dict[str, Any]]) -> bytes:
    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow([
        "Ticket ID", "Title", "Category", "Priority", "AI Score", "Status",
        "State", "City", "Locality", "Department", "Assigned Officer",
        "AI Mode", "Created At", "Resolved At",
    ])
    for c in complaints:
        writer.writerow([
            c.get("ticketCode", ""), c.get("title", ""), c.get("category", ""),
            c.get("priority", ""), c.get("aiPriorityScore", ""), c.get("status", ""),
            c.get("state", ""), c.get("city", ""), c.get("locality") or "",
            c.get("departmentName") or "", c.get("assignedOfficer") or "",
            c.get("aiModeLabel") or c.get("aiProvider", ""),
            format_date(c.get("createdAt")), format_date(c.get("resolvedAt")),
        ])
    return buf.getvalue().encode("utf-8")


def render_ai_insights_panel(analytics: dict[str, Any], key_suffix: str = "default") -> None:
    """Render AI Aggregated Insights card with transparent Gemini vs Rule-Based Fallback badge."""
    cache_key = f"ai_insights_{key_suffix}"
    sig_key = f"ai_insights_sig_{key_suffix}"
    k = analytics["kpis"]
    signature = f"{k['total']}:{k['resolved']}:{k['open']}:{k['criticalOpen']}:{len(analytics['byState'])}"

    head_col, btn_col = st.columns([4, 1])
    with btn_col:
        refresh = st.button("🔄 Refresh Insights", key=f"refresh_ins_{key_suffix}", width='stretch')

    if refresh or cache_key not in st.session_state or st.session_state.get(sig_key) != signature:
        with st.spinner("Generating aggregated AI insights..."):
            st.session_state[cache_key] = generate_analytics_insights(analytics)
            st.session_state[sig_key] = signature

    data = st.session_state[cache_key]
    meta = data.get("aiMeta", {})

    with head_col:
        st.markdown(
            f'<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:4px;">'
            f'<span style="font-size:1.05rem;font-weight:700;color:#fff;">✨ AI Aggregated Insights</span>'
            f'{ai_badge_html(meta.get("provider", "rule-based"), meta.get("modeLabel", ""))}'
            f'</div>'
            f'<div style="font-size:0.78rem;color:#94a3b8;">Automated executive takeaways synthesized from anonymized trends</div>',
            unsafe_allow_html=True,
        )

    st.markdown(
        f'<div class="cs-card-teal" style="font-size:0.9rem;color:#e2e8f0;line-height:1.55;">'
        f'{esc(data.get("executiveSummary", ""))}</div>',
        unsafe_allow_html=True,
    )

    insights = data.get("insights", [])
    for i in range(0, len(insights), 3):
        cols = st.columns(3)
        for col, ins in zip(cols, insights[i : i + 3]):
            sev = ins.get("severity", "info")
            sev_cls = f"cs-insight-{sev}" if sev in {"critical", "warning", "positive"} else ""
            icon = {"critical": "🚨", "warning": "📈", "positive": "✅"}.get(sev, "ℹ️")
            with col:
                st.markdown(
                    f'<div class="cs-insight {sev_cls}">'
                    f'<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:6px;">'
                    f'<span style="font-size:0.66rem;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;color:#cbd5e1;">{icon} {esc(ins.get("tag",""))}</span>'
                    f'<span class="cs-chip" style="font-family:JetBrains Mono,monospace;font-size:0.66rem;color:#5eead4;">{esc(ins.get("metric",""))}</span>'
                    f'</div>'
                    f'<div style="font-size:0.88rem;font-weight:700;color:#fff;margin-bottom:5px;line-height:1.35;">{esc(ins.get("title",""))}</div>'
                    f'<div style="font-size:0.76rem;color:#94a3b8;line-height:1.45;margin-bottom:8px;">{esc(ins.get("detail",""))}</div>'
                    f'<div style="font-size:0.74rem;color:#5eead4;border-top:1px solid rgba(71,85,105,0.45);padding-top:6px;">→ {esc(ins.get("recommendation",""))}</div>'
                    f'</div>',
                    unsafe_allow_html=True,
                )


def render_duplicate_warnings(matches: list[dict[str, Any]]) -> None:
    if not matches:
        return
    st.warning(f"Potential Duplicate Reports Detected ({len(matches)}) — linking prevents redundant municipal dispatches.")
    for m in matches:
        reasons = " · ".join(m.get("reasons", []))
        st.markdown(
            f'<div class="cs-card" style="border-color:rgba(251,191,36,0.35);background:rgba(245,158,11,0.06);padding:0.85rem;">'
            f'<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;">'
            f'<span style="font-family:JetBrains Mono,monospace;color:#5eead4;font-weight:700;font-size:0.78rem;">{esc(m["ticketCode"])} &nbsp;{status_badge_html(m["status"])}</span>'
            f'<span class="cs-badge cs-badge-medium">{m["similarity"]}% match</span>'
            f'</div>'
            f'<div style="font-size:0.85rem;font-weight:600;color:#fff;margin-top:5px;">{esc(m["title"])}</div>'
            f'<div style="font-size:0.74rem;color:#94a3b8;margin-top:3px;">📍 {esc(m.get("locality") or "")}, {esc(m["city"])} · {esc(format_relative(m.get("createdAt")))}</div>'
            f'<div style="font-size:0.7rem;color:#fde68a;margin-top:3px;">{esc(reasons)}</div>'
            f'</div>',
            unsafe_allow_html=True,
        )


def render_complaint_detail(
    user: dict[str, Any],
    complaint_id: int,
    departments: list[dict[str, Any]] | None = None,
    key_prefix: str = "detail",
) -> None:
    """Render full complaint detail panel: metadata, images, AI priority breakdown, admin workflow, timeline & comments."""
    detail, err = get_complaint_detail(user, complaint_id)
    if err or not detail:
        st.error(err or "Unable to load complaint details.")
        return

    c = detail["complaint"]
    updates = detail["updates"]
    is_admin = user.get("role") == "admin"

    st.markdown(
        f'<div class="cs-card-teal">'
        f'<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">'
        f'<span style="font-family:JetBrains Mono,monospace;font-size:0.78rem;font-weight:700;color:#5eead4;background:rgba(20,184,166,0.14);border:1px solid rgba(45,212,191,0.35);padding:2px 9px;border-radius:6px;">{esc(c["ticketCode"])}</span>'
        f'{status_badge_html(c["status"])}'
        f'{priority_badge_html(c["priority"], c["aiPriorityScore"])}'
        f'{ai_badge_html(c["aiProvider"], c["aiModeLabel"])}'
        f'</div>'
        f'<div style="font-size:1.15rem;font-weight:700;color:#fff;margin-bottom:6px;">{esc(c["title"])}</div>'
        f'<div style="font-size:0.86rem;color:#cbd5e1;line-height:1.55;">{esc(c["description"])}</div>'
        f'</div>',
        unsafe_allow_html=True,
    )

    m1, m2, m3, m4 = st.columns([2, 2, 2, 1])
    with m1:
        st.caption("LOCATION")
        loc = f"{c['locality'] + ', ' if c.get('locality') else ''}{c['city']}, {c['state']}"
        st.write(f"📍 {loc}")
    with m2:
        st.caption("DEPARTMENT / OFFICER")
        dept_txt = c.get("departmentName") or "Pending assignment"
        off_txt = f" ({c['assignedOfficer']})" if c.get("assignedOfficer") else ""
        st.write(f"🏛️ {dept_txt}{off_txt}")
    with m3:
        st.caption("REPORTED / RESOLVED")
        st.write(f"🕒 {format_datetime(c['createdAt'])}")
        if c.get("resolvedAt"):
            st.caption(f"✅ Resolved: {format_datetime(c['resolvedAt'])}")
    with m4:
        st.caption("ENDORSE")
        if st.button(f"👍 {c['upvotes']}", key=f"{key_prefix}_up_{c['id']}", width='stretch'):
            upvote_complaint(c["id"])
            st.toast("Endorsed complaint priority!")
            st.rerun()

    if is_admin and c.get("citizen"):
        cz = c["citizen"]
        st.caption(f"Reported by: **{cz.get('fullName')}** · {cz.get('email')}{' · ' + cz['phone'] if cz.get('phone') else ''}")

    if c.get("duplicateTicketCode"):
        st.warning(f"Linked as a potential duplicate of **{c['duplicateTicketCode']}** ({c.get('duplicateScore') or '—'}% similarity).")

    # Images gallery
    if c.get("images"):
        st.markdown("#### 📷 Supporting Evidence")
        img_cols = st.columns(min(4, len(c["images"])))
        for idx, img in enumerate(c["images"]):
            img_path = Path(img.get("url", ""))
            with img_cols[idx % len(img_cols)]:
                if img_path.exists():
                    st.image(str(img_path), caption=img.get("original_name", ""), width='stretch')
                else:
                    st.caption(f"Image unavailable: {img.get('original_name', '')}")

    # AI Explainable Priority Breakdown
    st.markdown("#### ✨ AI Analysis & Explainable Priority")
    if c.get("aiSummary"):
        st.info(f"**Summary:** {c['aiSummary']}")
    score_val = int(c.get("aiPriorityScore") or 0)
    st.progress(min(100, max(0, score_val)) / 100.0, text=f"Explainable Priority Score: {score_val} / 100")
    for f in c.get("aiPriorityFactors", []):
        fc1, fc2 = st.columns([5, 1])
        with fc1:
            st.markdown(f"**{f.get('label','Factor')}**  \n<span style='color:#94a3b8;font-size:0.78rem;'>{esc(f.get('reason',''))}</span>", unsafe_allow_html=True)
        with fc2:
            st.markdown(f"<div style='text-align:right;font-family:JetBrains Mono,monospace;color:#2dd4bf;font-weight:700;'>+{f.get('impact',0)}</div>", unsafe_allow_html=True)

    # Admin Workflow Controls
    if is_admin and departments is not None:
        st.markdown("#### 🛡️ Administrator Workflow & Assignment")
        with st.form(key=f"{key_prefix}_admin_form_{c['id']}"):
            a1, a2 = st.columns(2)
            with a1:
                new_status = st.selectbox("Status", STATUSES, index=STATUSES.index(c["status"]) if c["status"] in STATUSES else 0)
                dept_options = [None] + [d["id"] for d in departments]
                dept_labels = {None: "Unassigned", **{d["id"]: d["name"] for d in departments}}
                cur_dept_idx = dept_options.index(c["departmentId"]) if c["departmentId"] in dept_options else 0
                new_dept = st.selectbox("Department", dept_options, index=cur_dept_idx, format_func=lambda x: dept_labels.get(x, "Unassigned"))
            with a2:
                new_priority = st.selectbox("Priority", PRIORITIES, index=PRIORITIES.index(c["priority"]) if c["priority"] in PRIORITIES else 2)
                new_officer = st.text_input("Assigned Field Officer", value=c.get("assignedOfficer") or "", placeholder="e.g. R. Kulkarni")
            new_note = st.text_area("Update / Resolution Note (visible to citizen)", placeholder="Add dispatch update or resolution verification details...")
            saved = st.form_submit_button("💾 Save & Notify Citizen", type="primary")
            if saved:
                ok, msg = update_complaint_admin(user, c["id"], new_status, new_priority, new_dept, new_officer, new_note)
                if ok:
                    st.success(msg)
                    st.rerun()
                else:
                    st.error(msg)

    # Similar duplicates
    if detail.get("potentialDuplicates"):
        with st.expander(f"Similar Reports Nearby ({len(detail['potentialDuplicates'])})"):
            render_duplicate_warnings(detail["potentialDuplicates"][:3])

    # Activity Timeline
    st.markdown("#### 🕒 Activity & Resolution Timeline")
    for u in updates:
        badge = status_badge_html(u["statusTo"]) if u.get("statusTo") and u.get("statusTo") != u.get("statusFrom") else ""
        st.markdown(
            f'<div class="cs-card" style="padding:0.8rem 1rem;margin-bottom:0.45rem;">'
            f'<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;">'
            f'<span style="font-size:0.8rem;font-weight:700;color:#fff;">{esc(u["actorName"])} '
            f'<span style="font-size:0.65rem;color:#2dd4bf;text-transform:uppercase;margin-left:4px;">{esc(u["actorRole"])}</span></span>'
            f'<span style="font-size:0.7rem;color:#64748b;">{esc(format_datetime(u["createdAt"]))}</span>'
            f'</div>'
            f'<div style="margin:4px 0;">{badge}</div>'
            f'<div style="font-size:0.8rem;color:#cbd5e1;line-height:1.45;">{esc(u["message"])}</div>'
            f'</div>',
            unsafe_allow_html=True,
        )

    # Follow-up comment form
    with st.form(key=f"{key_prefix}_comment_{c['id']}", clear_on_submit=True):
        cm_text = st.text_input("Post a follow-up note or status question", placeholder="Type your update (min 3 chars)...")
        cm_send = st.form_submit_button("Post Comment")
        if cm_send:
            ok, msg = add_comment(user, c["id"], cm_text)
            if ok:
                st.success(msg)
                st.rerun()
            else:
                st.error(msg)
