"""Citizen Complaint History page with search, filters, table & full detail drawer."""

from __future__ import annotations

import pandas as pd
import streamlit as st

from modules.complaints import list_complaints
from modules.components import format_date, render_complaint_detail
from modules.config import CATEGORIES, STATUSES
from modules.styles import page_header


def render_citizen_complaints(user: dict) -> None:
    page_header(
        "My Complaint History",
        "Search, filter, and track every civic issue filed under your account",
    )

    f1, f2, f3, f4 = st.columns([2.2, 1.3, 1.2, 0.7])
    with f1:
        search = st.text_input("Search", placeholder="Ticket ID, title, locality or city...", key="cc_search")
    with f2:
        category = st.selectbox("Category", ["All"] + CATEGORIES, key="cc_cat")
    with f3:
        status = st.selectbox("Status", ["All"] + STATUSES, key="cc_status")
    with f4:
        st.markdown("<div style='height:26px;'></div>", unsafe_allow_html=True)
        if st.button("↺ Reset", width='stretch', key="cc_reset"):
            for k in ("cc_search", "cc_cat", "cc_status"):
                st.session_state.pop(k, None)
            st.rerun()

    items = list_complaints(user, search=search, category=category, status=status, limit=150)
    if not items:
        st.info("No matching complaints found. Try clearing your filters or file a new civic issue report.")
        if st.button("➕ Report Issue", type="primary"):
            st.session_state["page"] = "citizen_submit"
            st.rerun()
        return

    st.caption(f"Showing **{len(items)}** complaint(s)")
    df = pd.DataFrame([
        {
            "Ticket": c["ticketCode"],
            "Title": c["title"],
            "Category": c["category"],
            "Priority": f"{c['priority']} ({c['aiPriorityScore']})",
            "Status": c["status"],
            "City": c["city"],
            "Department": c.get("departmentName") or "—",
            "Photos": c["imageCount"],
            "Submitted": format_date(c["createdAt"]),
        }
        for c in items
    ])
    st.dataframe(df, width='stretch', hide_index=True)

    st.markdown("### Inspect Complaint & Timeline")
    options = {f"{c['ticketCode']} — {c['title'][:65]} ({c['status']})": c["id"] for c in items}
    chosen_label = st.selectbox("Select a complaint to open details, AI priority breakdown & comments", list(options.keys()), key="cc_pick")
    render_complaint_detail(user, options[chosen_label], key_prefix="cc")
