"""Citizen Dashboard — personal KPIs, quick action banner, recent reports & detail panel."""

from __future__ import annotations

import streamlit as st

from modules.analytics import get_citizen_kpis
from modules.complaints import list_complaints
from modules.components import format_relative, render_complaint_detail
from modules.styles import (
    esc,
    kpi_card_html,
    page_header,
    priority_badge_html,
    status_badge_html,
)


def render_citizen_dashboard(user: dict) -> None:
    first_name = (user.get("fullName") or "Citizen").split()[0]
    page_header(
        f"Welcome, {first_name}",
        "Track your reported civic issues and municipal progress updates",
    )

    k = get_citizen_kpis(user["id"])
    c1, c2, c3, c4 = st.columns(4)
    c1.markdown(kpi_card_html("My Reports", k["total"], "Total complaints filed", "teal"), unsafe_allow_html=True)
    c2.markdown(kpi_card_html("Resolved", k["resolved"], f"{k['resolutionRate']}% closure rate", "emerald"), unsafe_allow_html=True)
    c3.markdown(kpi_card_html("In Progress", k["inProgress"], f"{k['pending']} pending review", "amber"), unsafe_allow_html=True)
    c4.markdown(kpi_card_html("Critical Open", k["criticalOpen"], "High-priority tickets", "rose"), unsafe_allow_html=True)

    st.markdown("<div style='height:12px;'></div>", unsafe_allow_html=True)
    bc1, bc2 = st.columns([4, 1.3], vertical_alignment="center")
    with bc1:
        st.markdown(
            '<div class="cs-card-teal">'
            '<div style="font-size:1.05rem;font-weight:700;color:#fff;">Spot an infrastructure hazard nearby?</div>'
            '<div style="font-size:0.82rem;color:#cbd5e1;margin-top:3px;">Submit photos & location. Our AI auto-classifies priority, checks duplicates, and routes to the right department.</div>'
            '</div>',
            unsafe_allow_html=True,
        )
    with bc2:
        if st.button("➕ Submit Complaint", type="primary", width='stretch', key="cd_submit"):
            st.session_state["page"] = "citizen_submit"
            st.rerun()

    st.markdown("### Recent Complaint Activity")
    items = list_complaints(user, sort="updated", limit=8)
    if not items:
        st.info("No complaints submitted yet. Click **Submit Complaint** above to file your first civic issue report.")
        return

    selected_id = st.session_state.get("citizen_selected_id")
    for i in range(0, len(items), 2):
        cols = st.columns(2)
        for col, c in zip(cols, items[i : i + 2]):
            with col:
                st.markdown(
                    f'<div class="cs-card">'
                    f'<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;">'
                    f'<span style="font-family:JetBrains Mono,monospace;font-size:0.75rem;font-weight:700;color:#5eead4;">{esc(c["ticketCode"])}</span>'
                    f'<span>{priority_badge_html(c["priority"])} &nbsp;{status_badge_html(c["status"])}</span>'
                    f'</div>'
                    f'<div style="font-size:0.92rem;font-weight:700;color:#fff;margin:8px 0 4px 0;">{esc(c["title"])}</div>'
                    f'<div style="font-size:0.78rem;color:#94a3b8;line-height:1.45;margin-bottom:8px;">{esc((c.get("aiSummary") or "")[:140])}</div>'
                    f'<div style="font-size:0.72rem;color:#64748b;">'
                    f'<span class="cs-chip">{esc(c["category"])}</span> &nbsp;📍 {esc(c["city"])} · {esc(format_relative(c["updatedAt"]))}'
                    f'{" · 📷 " + str(c["imageCount"]) if c["imageCount"] > 0 else ""}'
                    f'</div></div>',
                    unsafe_allow_html=True,
                )
                if st.button(f"Inspect {c['ticketCode']}", key=f"cd_open_{c['id']}", width='stretch'):
                    st.session_state["citizen_selected_id"] = c["id"]
                    st.rerun()

    if selected_id:
        st.markdown("---")
        hc, bc = st.columns([5, 1])
        with hc:
            st.markdown("### Selected Complaint Details")
        with bc:
            if st.button("✕ Close", key="cd_close_detail"):
                st.session_state.pop("citizen_selected_id", None)
                st.rerun()
        render_complaint_detail(user, selected_id, key_prefix="cd")
