"""CivicSense AI — Python Streamlit Application Entry Point.

Run locally with:
    streamlit run app.py
"""

from __future__ import annotations

import streamlit as st

st.set_page_config(
    page_title="CivicSense AI — Smart Community Problem Reporting & Analytics",
    page_icon="🛡️",
    layout="wide",
    initial_sidebar_state="expanded",
)

from modules.ai import get_ai_status
from modules.complaints import get_notifications, mark_all_notifications_read
from modules.components import format_relative
from modules.seed import seed_database
from modules.styles import ai_badge_html, esc, inject_css, logo_html
from views.admin_analytics import render_admin_analytics
from views.admin_complaints import render_admin_complaints
from views.admin_dashboard import render_admin_dashboard
from views.auth_view import render_auth
from views.citizen_complaints import render_citizen_complaints
from views.citizen_dashboard import render_citizen_dashboard
from views.citizen_submit import render_citizen_submit
from views.landing import render_landing
from views.public_dashboard import render_public_dashboard


@st.cache_resource(show_spinner=False)
def _bootstrap_db() -> dict:
    """Ensure SQLite schema exists and seed realistic India-wide dataset once per process."""
    return seed_database(force=False)


def _nav_items_for_user(user: dict | None) -> list[tuple[str, str]]:
    if user and user.get("role") == "admin":
        return [
            ("admin_dashboard", "🛡️ Command Center"),
            ("admin_complaints", "📋 Manage Complaints"),
            ("admin_analytics", "📊 AI Analytics & Map"),
            ("public_dashboard", "🌐 Public Portal"),
            ("landing", "🏠 Home"),
        ]
    if user:
        return [
            ("citizen_dashboard", "📊 My Dashboard"),
            ("citizen_submit", "➕ Report an Issue"),
            ("citizen_complaints", "📋 My Complaints"),
            ("public_dashboard", "🌐 Public Dashboard"),
            ("landing", "🏠 Home"),
        ]
    return [
        ("landing", "🏠 Home"),
        ("public_dashboard", "🌐 Public Dashboard"),
        ("auth", "🔐 Sign In / Register"),
    ]


def _render_sidebar(user: dict | None, ai_status: dict) -> str:
    with st.sidebar:
        st.markdown(logo_html(show_tagline=True, size="md"), unsafe_allow_html=True)
        st.markdown("<hr style='border-color:rgba(51,65,85,0.6);margin:8px 0 12px 0;'>", unsafe_allow_html=True)

        section_label = (
            "Administration"
            if user and user["role"] == "admin"
            else "Citizen Workspace"
            if user
            else "Explore"
        )
        st.markdown(
            f"<div style='font-size:0.65rem;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:#64748b;margin-bottom:6px;'>{section_label}</div>",
            unsafe_allow_html=True,
        )

        items = _nav_items_for_user(user)
        keys = [k for k, _ in items]
        labels = {k: lbl for k, lbl in items}

        current_page = st.session_state.get("page", "landing")
        if current_page not in keys:
            current_page = keys[0]
            st.session_state["page"] = current_page

        chosen = st.radio(
            "Navigation",
            keys,
            index=keys.index(current_page),
            format_func=lambda k: labels[k],
            label_visibility="collapsed",
        )
        if chosen != current_page:
            st.session_state["page"] = chosen
            st.rerun()

        st.markdown("<div style='height:10px;'></div>", unsafe_allow_html=True)
        # AI Engine Transparency Card
        engine_desc = (
            "Live Gemini classification, priority scoring & insights active via backend."
            if ai_status["geminiConfigured"]
            else "Running transparent rule-based NLP triage, duplicate scoring & insights."
        )
        st.markdown(
            f'<div class="cs-card" style="padding:0.85rem;">'
            f'<div style="font-size:0.65rem;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:#94a3b8;margin-bottom:6px;">AI Triage Engine</div>'
            f'{ai_badge_html(ai_status["provider"], ai_status["modeLabel"])}'
            f'<div style="font-size:0.72rem;color:#94a3b8;margin-top:6px;line-height:1.45;">{esc(engine_desc)}</div>'
            f'</div>',
            unsafe_allow_html=True,
        )

        # Authenticated User Profile, Notifications & Sign Out
        if user:
            notifs, unread = get_notifications(user["id"])
            with st.expander(f"🔔 Notifications ({unread} unread)" if unread else "🔔 Notifications"):
                if unread > 0:
                    if st.button("✓ Mark all read", key="notif_mark_all", width='stretch'):
                        mark_all_notifications_read(user["id"])
                        st.rerun()
                if not notifs:
                    st.caption("No notifications yet.")
                else:
                    for n in notifs[:8]:
                        dot = "🟢 " if not n["isRead"] else ""
                        st.markdown(
                            f"<div style='font-size:0.74rem;padding:6px 0;border-bottom:1px solid rgba(51,65,85,0.45);'>"
                            f"<strong style='color:#f1f5f9;'>{dot}{esc(n['title'])}</strong> "
                            f"<span style='color:#64748b;font-size:0.66rem;'>· {esc(format_relative(n['createdAt']))}</span><br>"
                            f"<span style='color:#94a3b8;'>{esc(n['message'])}</span>"
                            f"</div>",
                            unsafe_allow_html=True,
                        )

            role_label = "Administrator" if user["role"] == "admin" else "Citizen"
            city_suffix = f" · {user['city']}" if user.get("city") else ""
            initials = "".join(p[0] for p in (user.get("fullName") or "U").split()[:2]).upper()
            st.markdown(
                f'<div style="display:flex;align-items:center;gap:10px;padding:8px 4px;margin-top:6px;">'
                f'<div style="width:34px;height:34px;border-radius:10px;background:rgba(20,184,166,0.2);border:1px solid rgba(45,212,191,0.4);display:flex;align-items:center;justify-content:center;font-weight:700;font-size:0.8rem;color:#5eead4;flex-shrink:0;">{esc(initials)}</div>'
                f'<div style="min-width:0;">'
                f'<div style="font-size:0.82rem;font-weight:700;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">{esc(user["fullName"])}</div>'
                f'<div style="font-size:0.7rem;color:#2dd4bf;">{esc(role_label + city_suffix)}</div>'
                f'</div></div>',
                unsafe_allow_html=True,
            )
            if st.button("🚪 Sign Out", width='stretch', key="sidebar_logout"):
                for k in ("user", "citizen_selected_id", "admin_selected_id", "last_submitted_ticket", "draft_ai_preview", "draft_duplicates"):
                    st.session_state.pop(k, None)
                st.session_state["page"] = "landing"
                st.rerun()

        st.markdown(
            "<div style='font-size:0.65rem;color:#475569;text-align:center;margin-top:14px;'>CivicSense AI · Streamlit Edition</div>",
            unsafe_allow_html=True,
        )
        return st.session_state.get("page", "landing")


def main() -> None:
    inject_css()
    try:
        _bootstrap_db()
    except Exception as exc:
        st.error(f"Database initialization failed: {exc}")
        st.stop()

    user = st.session_state.get("user")
    ai_status = get_ai_status()
    page = _render_sidebar(user, ai_status)

    try:
        if page == "landing":
            render_landing()
        elif page == "auth":
            render_auth()
        elif page == "public_dashboard":
            render_public_dashboard()
        elif page == "citizen_dashboard":
            if not user:
                st.session_state["page"] = "auth"
                st.rerun()
            render_citizen_dashboard(user)
        elif page == "citizen_submit":
            if not user:
                st.session_state["page"] = "auth"
                st.rerun()
            render_citizen_submit(user)
        elif page == "citizen_complaints":
            if not user:
                st.session_state["page"] = "auth"
                st.rerun()
            render_citizen_complaints(user)
        elif page == "admin_dashboard":
            if not user or user.get("role") != "admin":
                st.session_state["page"] = "auth"
                st.rerun()
            render_admin_dashboard(user)
        elif page == "admin_complaints":
            if not user or user.get("role") != "admin":
                st.session_state["page"] = "auth"
                st.rerun()
            render_admin_complaints(user)
        elif page == "admin_analytics":
            if not user or user.get("role") != "admin":
                st.session_state["page"] = "auth"
                st.rerun()
            render_admin_analytics(user)
        else:
            render_landing()
    except Exception as exc:
        st.error(f"Something went wrong while rendering this view: {exc}")
        st.info("Try refreshing the page or switching tabs from the sidebar.")


if __name__ == "__main__":
    main()
