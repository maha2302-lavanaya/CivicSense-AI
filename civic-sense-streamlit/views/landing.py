"""Landing page — dark navy & teal SaaS hero with live metrics, India map, AI cards & 3 portals."""

from __future__ import annotations

import streamlit as st

from modules.ai import get_ai_status
from modules.analytics import compute_analytics
from modules.india_map import build_india_hotspot_map
from modules.styles import ai_badge_html, kpi_card_html


def render_landing() -> None:
    ai_status = get_ai_status()
    stats = compute_analytics(include_pii_free_recent=False)
    k = stats["kpis"]
    user = st.session_state.get("user")

    left, right = st.columns([7, 5], gap="large")
    with left:
        st.markdown(
            f'<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:0.5rem;">'
            f'<span class="cs-badge cs-badge-gemini">✨ India-Wide Smart Civic Intelligence</span>'
            f'{ai_badge_html(ai_status["provider"], ai_status["modeLabel"])}'
            f'</div>'
            f'<h1 class="cs-hero-title">Smarter civic reporting for '
            f'<span class="cs-gradient-text">faster, safer Indian cities.</span></h1>'
            f'<p class="cs-hero-sub">CivicSense AI connects citizens and municipal administrators '
            f'on a single intelligent platform—automatically classifying public infrastructure issues, '
            f'scoring priority with explainable rules, detecting duplicates, and turning ground reports '
            f'into actionable analytics.</p>',
            unsafe_allow_html=True,
        )

        b1, b2, _ = st.columns([1.2, 1.3, 0.7])
        with b1:
            cta_label = "Report a Civic Issue →" if (not user or user["role"] == "citizen") else "Open Admin Console →"
            if st.button(cta_label, type="primary", width='stretch', key="hero_cta_1"):
                if not user:
                    st.session_state["auth_mode"] = "register"
                    st.session_state["page"] = "auth"
                elif user["role"] == "admin":
                    st.session_state["page"] = "admin_dashboard"
                else:
                    st.session_state["page"] = "citizen_submit"
                st.rerun()
        with b2:
            if st.button("🌐 Explore Public Dashboard", width='stretch', key="hero_cta_2"):
                st.session_state["page"] = "public_dashboard"
                st.rerun()

        st.markdown("<div style='height:14px;'></div>", unsafe_allow_html=True)
        c1, c2, c3, c4 = st.columns(4)
        c1.markdown(kpi_card_html("Total Reports", k["total"], "Live DB records", "teal"), unsafe_allow_html=True)
        c2.markdown(kpi_card_html("Resolution Rate", f"{k['resolutionRate']}%", "Verified closures", "emerald"), unsafe_allow_html=True)
        c3.markdown(kpi_card_html("States Covered", k["statesCovered"], "Pan-India reach", "sky"), unsafe_allow_html=True)
        c4.markdown(kpi_card_html("Active Cities", k["citiesCovered"], "Urban hubs", "indigo"), unsafe_allow_html=True)

    with right:
        st.markdown('<div class="cs-card" style="padding:0.65rem;">', unsafe_allow_html=True)
        st.plotly_chart(
            build_india_hotspot_map(stats["byCity"], height=410),
            width='stretch',
            config={"displayModeBar": False},
        )
        st.markdown("</div>", unsafe_allow_html=True)

    st.markdown("<div style='height:18px;'></div>", unsafe_allow_html=True)
    st.markdown(
        '<div style="font-size:0.7rem;font-weight:700;letter-spacing:0.16em;text-transform:uppercase;color:#2dd4bf;">Explainable AI Engine</div>'
        '<h2 style="font-size:1.75rem;font-weight:800;color:#fff;margin:0.2rem 0 0.4rem 0;">Built for operational clarity, not black-box guesses.</h2>'
        '<p style="color:#94a3b8;font-size:0.9rem;max-width:740px;margin-bottom:1rem;">Powered securely on the backend by Google Gemini API when configured, with an automatic, transparent rule-based fallback engine so every triage workflow always works reliably.</p>',
        unsafe_allow_html=True,
    )

    features = [
        ("⚡", "Auto-Classification", "Instantly maps natural-language complaints into 10 municipal infrastructure categories and recommends the responsible department."),
        ("🛡️", "Explainable Priority Scoring", "Assigns Critical, High, Medium, or Low severity with itemized factor breakdowns—hazards, nearby schools/hospitals, duration, and impact."),
        ("🧩", "Duplicate Detection", "Compares text similarity, category, locality, and geographic distance to flag nearby duplicate tickets before redundant dispatch."),
        ("✨", "Concise Ticket Summaries", "Condenses lengthy citizen descriptions into crisp executive one-liners so field officers triage queues in seconds."),
        ("📈", "AI Analytics Insights", "Synthesizes hotspots, SLA risks, surging categories, and department performance benchmarks with actionable recommendations."),
        ("🔒", "Privacy-First Public Data", "Role-based access ensures citizen emails, phone numbers, and identities stay strictly protected while aggregated statistics stay open."),
    ]
    for i in range(0, len(features), 3):
        cols = st.columns(3)
        for col, (ico, title, desc) in zip(cols, features[i : i + 3]):
            with col:
                st.markdown(
                    f'<div class="cs-card" style="min-height:155px;">'
                    f'<div style="font-size:1.35rem;margin-bottom:8px;">{ico}</div>'
                    f'<div style="font-size:1rem;font-weight:700;color:#fff;margin-bottom:6px;">{title}</div>'
                    f'<div style="font-size:0.83rem;color:#94a3b8;line-height:1.5;">{desc}</div>'
                    f'</div>',
                    unsafe_allow_html=True,
                )

    st.markdown("<div style='height:18px;'></div>", unsafe_allow_html=True)
    st.markdown(
        '<div style="text-align:center;margin-bottom:1rem;">'
        '<div style="font-size:0.7rem;font-weight:700;letter-spacing:0.16em;text-transform:uppercase;color:#2dd4bf;">Three Purpose-Built Modules</div>'
        '<h2 style="font-size:1.75rem;font-weight:800;color:#fff;margin:0.2rem 0;">One platform for every civic stakeholder.</h2>'
        '</div>',
        unsafe_allow_html=True,
    )
    p1, p2, p3 = st.columns(3)
    portals = [
        (p1, "👥 Citizen Portal", "Report, attach proof & track transparently", [
            "Self-register & securely sign in",
            "Submit complaints with GPS & photo uploads",
            "Live AI category, priority & duplicate check",
            "Real-time status timeline & notifications",
        ], "Open Citizen Portal", "citizen_or_reg"),
        (p2, "🛡️ Administrator Console", "Triage, assign & resolve at city scale", [
            "Filter all complaints by state, city, status & priority",
            "Assign tickets to municipal departments & officers",
            "Monitor SLA turnaround & department benchmarks",
            "Export CSV reports & trigger AI insights",
        ], "Admin Sign In", "admin_or_login"),
        (p3, "🌐 Public Dashboard", "Open civic transparency across India", [
            "Aggregated KPIs & 6-month trend curves",
            "Interactive India hotspot density map",
            "Resolution rates by state & category",
            "Zero personal citizen information exposed",
        ], "View Public Data", "public_dashboard"),
    ]
    for col, badge, title, bullets, cta, target in portals:
        with col:
            li_html = "".join(f"<li style='margin-bottom:6px;'>✓ &nbsp;{b}</li>" for b in bullets)
            st.markdown(
                f'<div class="cs-card" style="min-height:245px;">'
                f'<span class="cs-chip" style="color:#5eead4;border-color:rgba(45,212,191,0.3);">{badge}</span>'
                f'<div style="font-size:1.1rem;font-weight:700;color:#fff;margin:10px 0;">{title}</div>'
                f'<ul style="list-style:none;padding:0;margin:0;color:#cbd5e1;font-size:0.83rem;">{li_html}</ul>'
                f'</div>',
                unsafe_allow_html=True,
            )
            if st.button(cta, key=f"portal_{target}", width='stretch'):
                if target == "public_dashboard":
                    st.session_state["page"] = "public_dashboard"
                elif target == "citizen_or_reg":
                    if user and user["role"] == "citizen":
                        st.session_state["page"] = "citizen_dashboard"
                    else:
                        st.session_state["auth_mode"] = "register"
                        st.session_state["page"] = "auth"
                else:
                    if user and user["role"] == "admin":
                        st.session_state["page"] = "admin_dashboard"
                    else:
                        st.session_state["auth_mode"] = "login"
                        st.session_state["page"] = "auth"
                st.rerun()

    st.markdown("<div style='height:12px;'></div>", unsafe_allow_html=True)
    s1, s2, s3 = st.columns(3)
    steps = [
        (s1, "01", "Pinpoint & Document", "Citizens describe an issue, attach photo evidence, and pin their Indian city & locality."),
        (s2, "02", "AI Triage & Routing", "CivicSense AI classifies the category, scores severity with explainable rules, and checks duplicates."),
        (s3, "03", "Resolve & Measure", "Departments receive assigned tickets, update progress live, and feed anonymized national analytics."),
    ]
    for col, num, title, desc in steps:
        with col:
            st.markdown(
                f'<div class="cs-card" style="display:flex;gap:14px;align-items:flex-start;">'
                f'<span style="font-family:JetBrains Mono,monospace;font-size:1.45rem;font-weight:800;color:#2dd4bf;">{num}</span>'
                f'<div><div style="font-size:0.95rem;font-weight:700;color:#fff;">{title}</div>'
                f'<div style="font-size:0.78rem;color:#94a3b8;margin-top:3px;line-height:1.45;">{desc}</div></div></div>',
                unsafe_allow_html=True,
            )
