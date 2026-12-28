"""Administrator Command Center — KPIs, MoM delta, charts, critical queue, India map & AI insights."""

from __future__ import annotations

import streamlit as st

from modules.analytics import compute_analytics
from modules.charts import monthly_trend_chart, status_donut_chart
from modules.complaints import get_departments, list_complaints
from modules.components import (
    format_hours,
    format_relative,
    render_ai_insights_panel,
    render_complaint_detail,
)
from modules.india_map import build_india_hotspot_map
from modules.styles import esc, kpi_card_html, page_header, priority_badge_html, status_badge_html


def render_admin_dashboard(user: dict) -> None:
    if user.get("role") != "admin":
        st.error("Administrator access required.")
        return

    page_header(
        "Administrator Command Center",
        "India-wide civic issue triage, SLA monitoring & AI intelligence",
    )

    data = compute_analytics(include_pii_free_recent=False)
    k = data["kpis"]
    depts = get_departments()

    c1, c2, c3, c4, c5, c6 = st.columns(6)
    c1.markdown(kpi_card_html("Total Reports", k["total"], f"{k['thisMonth']} this mo", "teal", delta=k["thisMonth"] - k["lastMonth"], delta_label="MoM"), unsafe_allow_html=True)
    c2.markdown(kpi_card_html("Resolved", k["resolved"], f"Avg {format_hours(k['avgResolutionHours'])}", "emerald"), unsafe_allow_html=True)
    c3.markdown(kpi_card_html("Open Queue", k["open"], f"{k['pending']} unreviewed", "amber"), unsafe_allow_html=True)
    c4.markdown(kpi_card_html("Critical Open", k["criticalOpen"], f"{k['highOpen']} high open", "rose"), unsafe_allow_html=True)
    c5.markdown(kpi_card_html("Resolution Rate", f"{k['resolutionRate']}%", "SLA target 65%", "sky"), unsafe_allow_html=True)
    c6.markdown(kpi_card_html("Citizens", data["meta"]["registeredCitizens"], f"{k['potentialDuplicates']} dup. linked", "indigo"), unsafe_allow_html=True)

    st.markdown("<div style='height:14px;'></div>", unsafe_allow_html=True)
    r1, r2 = st.columns([7, 5], gap="medium")
    with r1:
        st.markdown('<div class="cs-card"><strong style="color:#fff;">6-Month Volume vs Resolution</strong><br><span style="color:#94a3b8;font-size:0.78rem;">Real-time inflow and closure performance</span>', unsafe_allow_html=True)
        st.plotly_chart(monthly_trend_chart(data["monthlyTrends"]), width='stretch', config={"displayModeBar": False})
        st.markdown("</div>", unsafe_allow_html=True)
    with r2:
        st.markdown('<div class="cs-card"><strong style="color:#fff;">Pipeline Breakdown</strong><br><span style="color:#94a3b8;font-size:0.78rem;">Active complaints by workflow stage</span>', unsafe_allow_html=True)
        st.plotly_chart(status_donut_chart(data["statusBreakdown"]), width='stretch', config={"displayModeBar": False})
        st.markdown("</div>", unsafe_allow_html=True)

    q_col, m_col = st.columns([7, 5], gap="medium")
    with q_col:
        st.markdown('<div class="cs-card"><strong style="color:#fff;">🚨 Critical Priority Queue</strong><br><span style="color:#94a3b8;font-size:0.78rem;">Click triage on any ticket to assign department or update status</span></div>', unsafe_allow_html=True)
        crit_items = list_complaints(user, priority="Critical", sort="newest", limit=6)
        if not crit_items:
            st.success("No critical-priority tickets in the queue!")
        else:
            for c in crit_items:
                dup_tag = " · 🧩 Dup" if c.get("duplicateTicketCode") else ""
                st.markdown(
                    f'<div class="cs-card" style="border-color:rgba(244,63,94,0.28);padding:0.85rem 1rem;margin-bottom:0.45rem;">'
                    f'<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;">'
                    f'<span style="font-family:JetBrains Mono,monospace;color:#5eead4;font-weight:700;font-size:0.78rem;">{esc(c["ticketCode"])} &nbsp;{priority_badge_html(c["priority"], c["aiPriorityScore"])} &nbsp;{status_badge_html(c["status"])}</span>'
                    f'<span style="font-size:0.7rem;color:#94a3b8;">{esc(format_relative(c["createdAt"]))}</span>'
                    f'</div>'
                    f'<div style="font-size:0.88rem;font-weight:700;color:#fff;margin-top:5px;">{esc(c["title"])}</div>'
                    f'<div style="font-size:0.74rem;color:#94a3b8;margin-top:2px;">{esc(c["city"])}, {esc(c["state"])} · {esc(c.get("departmentName") or "Unassigned")}{dup_tag}</div>'
                    f'</div>',
                    unsafe_allow_html=True,
                )
                if st.button(f"Triage {c['ticketCode']} →", key=f"adm_q_{c['id']}", width='stretch'):
                    st.session_state["admin_selected_id"] = c["id"]
                    st.rerun()

    with m_col:
        st.markdown('<div class="cs-card"><strong style="color:#fff;">National Hotspot Map</strong><br><span style="color:#94a3b8;font-size:0.78rem;">Severity-coded density across Indian hubs</span>', unsafe_allow_html=True)
        st.plotly_chart(build_india_hotspot_map(data["byCity"], height=390), width='stretch', config={"displayModeBar": False})
        st.markdown("</div>", unsafe_allow_html=True)

    selected_id = st.session_state.get("admin_selected_id")
    if selected_id:
        st.markdown("---")
        hc, bc = st.columns([5, 1])
        with hc:
            st.markdown("### Ticket Triage & Workflow")
        with bc:
            if st.button("✕ Close", key="adm_dash_close"):
                st.session_state.pop("admin_selected_id", None)
                st.rerun()
        render_complaint_detail(user, selected_id, departments=depts, key_prefix="adm_dash")

    st.markdown("<div style='height:12px;'></div>", unsafe_allow_html=True)
    render_ai_insights_panel(data, key_suffix="admin_dash")
