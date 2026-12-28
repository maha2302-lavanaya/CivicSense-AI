"""Administrator Complaint Management Console — multi-filter table, CSV export & workflow drawer."""

from __future__ import annotations

import pandas as pd
import streamlit as st

from modules.analytics import compute_analytics
from modules.complaints import get_departments, list_complaints
from modules.components import complaints_to_csv_bytes, format_date, render_complaint_detail
from modules.config import CATEGORIES, PRIORITIES, STATUSES
from modules.styles import page_header


def render_admin_complaints(user: dict) -> None:
    if user.get("role") != "admin":
        st.error("Administrator access required.")
        return

    page_header(
        "Complaint Management Console",
        "Filter, sort, export CSV, assign departments, and update complaint workflows",
    )

    depts = get_departments()
    base = compute_analytics(include_pii_free_recent=False)
    states = ["All"] + base["filtersAvailable"]["states"]
    dept_map = {"All": "All", **{d["name"]: d["id"] for d in depts}}

    f1, f2, f3, f4 = st.columns([2.2, 1.1, 1.2, 1.2])
    with f1:
        search = st.text_input("Search", placeholder="Ticket ID, title, locality, city or keyword...", key="ac_search")
    with f2:
        sel_state = st.selectbox("State", states, key="ac_state")
    with f3:
        sel_cat = st.selectbox("Category", ["All"] + CATEGORIES, key="ac_cat")
    with f4:
        sort_label = st.selectbox("Sort", ["Newest First", "Highest AI Priority", "Recently Updated", "Oldest First"], key="ac_sort")
        sort_map = {
            "Newest First": "newest",
            "Highest AI Priority": "priority",
            "Recently Updated": "updated",
            "Oldest First": "oldest",
        }

    g1, g2, g3, g4 = st.columns([1.2, 1.2, 1.4, 0.8])
    with g1:
        sel_status = st.selectbox("Status", ["All"] + STATUSES, key="ac_status")
    with g2:
        sel_priority = st.selectbox("Priority", ["All"] + PRIORITIES, key="ac_priority")
    with g3:
        sel_dept_name = st.selectbox("Department", list(dept_map.keys()), key="ac_dept")
    with g4:
        st.markdown("<div style='height:26px;'></div>", unsafe_allow_html=True)
        if st.button("↺ Reset", width='stretch', key="ac_reset"):
            for k in ("ac_search", "ac_state", "ac_cat", "ac_sort", "ac_status", "ac_priority", "ac_dept"):
                st.session_state.pop(k, None)
            st.rerun()

    items = list_complaints(
        user,
        search=search,
        state=sel_state,
        category=sel_cat,
        status=sel_status,
        priority=sel_priority,
        department_id=dept_map[sel_dept_name],
        sort=sort_map[sort_label],
        limit=200,
    )

    tc1, tc2 = st.columns([4, 1.2], vertical_alignment="center")
    with tc1:
        st.caption(f"Showing **{len(items)}** civic report(s) matching current filters")
    with tc2:
        st.download_button(
            "⬇️ Export CSV",
            data=complaints_to_csv_bytes(items),
            file_name="civicsense-complaints.csv",
            mime="text/csv",
            disabled=len(items) == 0,
            width='stretch',
        )

    if not items:
        st.info("No complaints match your filters. Try resetting or broadening your search criteria.")
        return

    df = pd.DataFrame([
        {
            "Ticket": c["ticketCode"],
            "Title": c["title"],
            "Citizen": (c.get("citizen") or {}).get("fullName", "Citizen"),
            "City": c["city"],
            "State": c["state"],
            "Category": c["category"],
            "Priority": f"{c['priority']} ({c['aiPriorityScore']})",
            "Status": c["status"],
            "Department": c.get("departmentName") or "Unassigned",
            "Officer": c.get("assignedOfficer") or "—",
            "AI Engine": c["aiModeLabel"],
            "Dup": c.get("duplicateTicketCode") or "",
            "Date": format_date(c["createdAt"]),
        }
        for c in items
    ])
    st.dataframe(df, width='stretch', hide_index=True)

    st.markdown("### Update Complaint Workflow")
    options = {f"{c['ticketCode']} — {c['title'][:60]} [{c['status']} | {c['priority']}]": c["id"] for c in items}
    chosen = st.selectbox("Choose a complaint to inspect, assign department/officer, or update status", list(options.keys()), key="ac_pick")
    render_complaint_detail(user, options[chosen], departments=depts, key_prefix="ac")
