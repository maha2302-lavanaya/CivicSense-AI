"""Admin AI Analytics & Department SLA benchmark page."""

from __future__ import annotations

import pandas as pd
import streamlit as st

from modules.analytics import compute_analytics
from modules.charts import (
    category_bar_chart,
    department_sla_chart,
    monthly_trend_chart,
    priority_bar_chart,
    status_donut_chart,
)
from modules.components import format_hours, render_ai_insights_panel
from modules.config import CATEGORIES
from modules.india_map import build_india_hotspot_map
from modules.styles import kpi_card_html, page_header


def render_admin_analytics(user: dict) -> None:
    if user.get("role") != "admin":
        st.error("Administrator access required.")
        return

    page_header(
        "AI Analytics & Department SLA",
        "Comprehensive geographic, category, trend & operational performance intelligence",
    )

    base = compute_analytics(include_pii_free_recent=False)
    states = ["All"] + base["filtersAvailable"]["states"]
    cities = base["filtersAvailable"]["cities"]

    f1, f2, f3, f4, f5 = st.columns([1.2, 1.2, 1.3, 1.1, 0.8])
    with f1:
        sel_state = st.selectbox("State", states, key="aa_state")
    city_opts = ["All"] + sorted([c["city"] for c in cities if sel_state == "All" or c["state"] == sel_state])
    with f2:
        sel_city = st.selectbox("City Focus", city_opts, key="aa_city")
    with f3:
        sel_cat = st.selectbox("Category", ["All"] + CATEGORIES, key="aa_cat")
    with f4:
        tf_label = st.selectbox("Window", ["Last 6 Months", "Last 30 Days", "Last 90 Days"], key="aa_days")
        days_map = {"Last 6 Months": "", "Last 30 Days": "30", "Last 90 Days": "90"}
    with f5:
        st.markdown("<div style='height:26px;'></div>", unsafe_allow_html=True)
        if st.button("↺ Reset", width='stretch', key="aa_reset"):
            for k in ("aa_state", "aa_city", "aa_cat", "aa_days"):
                st.session_state.pop(k, None)
            st.rerun()

    data = compute_analytics(
        filters={"state": sel_state, "city": sel_city, "category": sel_cat, "days": days_map[tf_label]},
        include_pii_free_recent=False,
    )
    k = data["kpis"]

    k1, k2, k3, k4, k5, k6 = st.columns(6)
    k1.markdown(kpi_card_html("Total", k["total"], f"{k['citiesCovered']} cities", "teal"), unsafe_allow_html=True)
    k2.markdown(kpi_card_html("Resolved", k["resolved"], "Closed tickets", "emerald"), unsafe_allow_html=True)
    k3.markdown(kpi_card_html("Open", k["open"], f"{k['inProgress']} active", "amber"), unsafe_allow_html=True)
    k4.markdown(kpi_card_html("Critical Open", k["criticalOpen"], "Urgent risk", "rose"), unsafe_allow_html=True)
    k5.markdown(kpi_card_html("Resolution Rate", f"{k['resolutionRate']}%", f"Avg {format_hours(k['avgResolutionHours'])}", "sky"), unsafe_allow_html=True)
    k6.markdown(kpi_card_html("Duplicates Linked", k["potentialDuplicates"], "Saved dispatches", "indigo"), unsafe_allow_html=True)

    st.markdown("<div style='height:12px;'></div>", unsafe_allow_html=True)
    render_ai_insights_panel(data, key_suffix=f"aa_{sel_state}_{sel_city}_{sel_cat}_{tf_label}")

    st.markdown("<div style='height:12px;'></div>", unsafe_allow_html=True)
    r1, r2 = st.columns(2, gap="medium")
    with r1:
        st.markdown('<div class="cs-card"><strong style="color:#fff;">Department Resolution Rate (%)</strong><br><span style="color:#94a3b8;font-size:0.78rem;">Benchmark municipal closure velocity across departments</span>', unsafe_allow_html=True)
        st.plotly_chart(department_sla_chart(data["byDepartment"]), width='stretch', config={"displayModeBar": False})
        st.markdown("</div>", unsafe_allow_html=True)
    with r2:
        st.markdown('<div class="cs-card"><strong style="color:#fff;">Interactive India Issue Map</strong><br><span style="color:#94a3b8;font-size:0.78rem;">Hover bubbles to inspect city-level volume & criticality</span>', unsafe_allow_html=True)
        st.plotly_chart(build_india_hotspot_map(data["byCity"], selected_city=sel_city, height=325), width='stretch', config={"displayModeBar": False})
        st.markdown("</div>", unsafe_allow_html=True)

    r3, r4 = st.columns(2, gap="medium")
    with r3:
        st.markdown('<div class="cs-card"><strong style="color:#fff;">Monthly Trend Trajectory</strong>', unsafe_allow_html=True)
        st.plotly_chart(monthly_trend_chart(data["monthlyTrends"]), width='stretch', config={"displayModeBar": False})
        st.markdown("</div>", unsafe_allow_html=True)
    with r4:
        st.markdown('<div class="cs-card"><strong style="color:#fff;">Category Volume (Resolved vs Open)</strong>', unsafe_allow_html=True)
        st.plotly_chart(category_bar_chart(data["byCategory"]), width='stretch', config={"displayModeBar": False})
        st.markdown("</div>", unsafe_allow_html=True)

    b1, b2, b3 = st.columns([4, 4, 4], gap="medium")
    with b1:
        st.markdown('<div class="cs-card"><strong style="color:#fff;">Status Distribution</strong>', unsafe_allow_html=True)
        st.plotly_chart(status_donut_chart(data["statusBreakdown"]), width='stretch', config={"displayModeBar": False})
        st.markdown("</div>", unsafe_allow_html=True)
    with b2:
        st.markdown('<div class="cs-card"><strong style="color:#fff;">Priority Distribution</strong>', unsafe_allow_html=True)
        st.plotly_chart(priority_bar_chart(data["priorityBreakdown"]), width='stretch', config={"displayModeBar": False})
        st.markdown("</div>", unsafe_allow_html=True)
    with b3:
        st.markdown('<div class="cs-card"><strong style="color:#fff;">Department SLA Table</strong></div>', unsafe_allow_html=True)
        sla_df = pd.DataFrame([
            {
                "Department": d["name"],
                "Closed/Total": f"{d['resolved']}/{d['total']}",
                "Rate": f"{d['resolutionRate']}%",
                "SLA Target": f"{d['slaHours']}h",
                "Avg Time": format_hours(d["avgHours"]),
            }
            for d in data["byDepartment"]
        ])
        st.dataframe(sla_df, width='stretch', hide_index=True, height=280)
