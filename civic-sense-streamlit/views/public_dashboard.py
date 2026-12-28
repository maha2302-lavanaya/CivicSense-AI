"""Public Civic Dashboard — strictly aggregated, privacy-safe India-wide statistics."""

from __future__ import annotations

import pandas as pd
import streamlit as st

from modules.analytics import compute_analytics
from modules.charts import (
    category_bar_chart,
    monthly_trend_chart,
    priority_bar_chart,
    status_donut_chart,
)
from modules.components import format_date, format_hours, render_ai_insights_panel
from modules.config import CATEGORIES
from modules.india_map import build_india_hotspot_map
from modules.styles import esc, kpi_card_html, page_header


def render_public_dashboard() -> None:
    page_header(
        "Public Civic Dashboard",
        "Aggregated, privacy-safe infrastructure issue statistics across India",
    )

    st.markdown(
        '<div class="cs-banner-privacy">'
        '🔒 <strong>Open Civic Transparency:</strong> All statistics below are strictly aggregated. '
        'Private citizen names, emails, phones, and exact street addresses are never exposed.'
        '</div>',
        unsafe_allow_html=True,
    )

    # Load available filters
    base = compute_analytics(include_pii_free_recent=False)
    states = ["All"] + base["filtersAvailable"]["states"]
    city_pairs = base["filtersAvailable"]["cities"]

    with st.container():
        f1, f2, f3, f4, f5 = st.columns([1.2, 1.2, 1.3, 1.1, 0.8])
        with f1:
            sel_state = st.selectbox("State / UT", states, key="pub_state")
        city_opts = ["All"] + sorted(
            [c["city"] for c in city_pairs if sel_state == "All" or c["state"] == sel_state]
        )
        with f2:
            sel_city = st.selectbox("City", city_opts, key="pub_city")
        with f3:
            sel_cat = st.selectbox("Category", ["All"] + CATEGORIES, key="pub_cat")
        with f4:
            tf_label = st.selectbox("Timeframe", ["Last 6 Months", "Last 30 Days", "Last 90 Days"], key="pub_days")
            days_map = {"Last 6 Months": "", "Last 30 Days": "30", "Last 90 Days": "90"}
        with f5:
            st.markdown("<div style='height:26px;'></div>", unsafe_allow_html=True)
            if st.button("↺ Reset", width='stretch', key="pub_reset"):
                for k in ("pub_state", "pub_city", "pub_cat", "pub_days"):
                    st.session_state.pop(k, None)
                st.rerun()

    data = compute_analytics(
        filters={
            "state": sel_state,
            "city": sel_city,
            "category": sel_cat,
            "days": days_map[tf_label],
        },
        include_pii_free_recent=True,
    )
    k = data["kpis"]

    k1, k2, k3, k4, k5, k6 = st.columns(6)
    k1.markdown(kpi_card_html("Total Reports", k["total"], f"{k['citiesCovered']} cities", "teal"), unsafe_allow_html=True)
    k2.markdown(kpi_card_html("Resolved", k["resolved"], "Verified closures", "emerald"), unsafe_allow_html=True)
    k3.markdown(kpi_card_html("Active / Open", k["open"], f"{k['inProgress']} in progress", "amber"), unsafe_allow_html=True)
    k4.markdown(kpi_card_html("Critical Open", k["criticalOpen"], "High-risk hazards", "rose"), unsafe_allow_html=True)
    k5.markdown(kpi_card_html("Resolution Rate", f"{k['resolutionRate']}%", "Target 65%", "sky"), unsafe_allow_html=True)
    k6.markdown(kpi_card_html("Avg Turnaround", format_hours(k["avgResolutionHours"]), f"{k['statesCovered']} states", "indigo"), unsafe_allow_html=True)

    st.markdown("<div style='height:14px;'></div>", unsafe_allow_html=True)
    c_left, c_right = st.columns([7, 5], gap="medium")
    with c_left:
        st.markdown('<div class="cs-card"><strong style="color:#fff;">Complaint vs. Resolution Trends</strong><br><span style="color:#94a3b8;font-size:0.78rem;">6-month inflow and municipal closure trajectory</span>', unsafe_allow_html=True)
        st.plotly_chart(monthly_trend_chart(data["monthlyTrends"]), width='stretch', config={"displayModeBar": False})
        s1, s2, s3 = st.columns(3)
        s1.metric("Pending Triage", k["pending"])
        s2.metric("In Progress", k["inProgress"])
        s3.metric("Duplicates Linked", k["potentialDuplicates"])
        st.markdown("</div>", unsafe_allow_html=True)

    with c_right:
        st.markdown('<div class="cs-card"><strong style="color:#fff;">Interactive India Hotspot Map</strong><br><span style="color:#94a3b8;font-size:0.78rem;">Hover city nodes to inspect regional metrics</span>', unsafe_allow_html=True)
        st.plotly_chart(build_india_hotspot_map(data["byCity"], selected_city=sel_city, height=375), width='stretch', config={"displayModeBar": False})
        st.markdown("</div>", unsafe_allow_html=True)

    r1, r2, r3 = st.columns([5, 4, 3], gap="medium")
    with r1:
        st.markdown('<div class="cs-card"><strong style="color:#fff;">Complaints by Category</strong>', unsafe_allow_html=True)
        st.plotly_chart(category_bar_chart(data["byCategory"]), width='stretch', config={"displayModeBar": False})
        st.markdown("</div>", unsafe_allow_html=True)
    with r2:
        st.markdown('<div class="cs-card"><strong style="color:#fff;">Status Distribution</strong>', unsafe_allow_html=True)
        st.plotly_chart(status_donut_chart(data["statusBreakdown"]), width='stretch', config={"displayModeBar": False})
        st.markdown("</div>", unsafe_allow_html=True)
    with r3:
        st.markdown('<div class="cs-card"><strong style="color:#fff;">Priority Mix</strong>', unsafe_allow_html=True)
        st.plotly_chart(priority_bar_chart(data["priorityBreakdown"]), width='stretch', config={"displayModeBar": False})
        st.markdown("</div>", unsafe_allow_html=True)

    st.markdown("<div style='height:8px;'></div>", unsafe_allow_html=True)
    render_ai_insights_panel(data, key_suffix=f"pub_{sel_state}_{sel_city}_{sel_cat}_{tf_label}")

    st.markdown("<div style='height:12px;'></div>", unsafe_allow_html=True)
    b_left, b_right = st.columns([5, 7], gap="medium")
    with b_left:
        st.markdown('<div class="cs-card"><strong style="color:#fff;">State-Level Performance</strong><br><span style="color:#94a3b8;font-size:0.78rem;">Top states by volume and resolution rate</span></div>', unsafe_allow_html=True)
        for s in data["byState"][:10]:
            st.markdown(
                f'<div style="display:flex;justify-content:space-between;font-size:0.8rem;margin-top:6px;">'
                f'<span style="color:#e2e8f0;font-weight:600;">{esc(s["state"])}</span>'
                f'<span style="font-family:JetBrains Mono,monospace;color:#94a3b8;"><strong style="color:#fff;">{s["resolved"]}</strong>/{s["total"]} · <span style="color:#6ee7b7;">{s["resolutionRate"]}%</span></span>'
                f'</div>',
                unsafe_allow_html=True,
            )
            st.progress(max(0, min(100, s["resolutionRate"])) / 100.0)

    with b_right:
        st.markdown('<div class="cs-card"><strong style="color:#fff;">Recent Civic Activity (Anonymized)</strong><br><span style="color:#94a3b8;font-size:0.78rem;">Latest public infrastructure updates with PII stripped</span></div>', unsafe_allow_html=True)
        if data["publicHighlights"]:
            df = pd.DataFrame([
                {
                    "Ticket": r["ticketCode"],
                    "Category": r["category"],
                    "City": r["city"],
                    "State": r["state"],
                    "Priority": r["priority"],
                    "Status": r["status"],
                    "Date": format_date(r["createdAt"]),
                }
                for r in data["publicHighlights"]
            ])
            st.dataframe(df, width='stretch', hide_index=True)
        else:
            st.info("No complaints match the current filters.")
