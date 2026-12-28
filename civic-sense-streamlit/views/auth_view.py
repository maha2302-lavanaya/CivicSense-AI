"""Sign In & Citizen Registration view matching original role-based access UX."""

from __future__ import annotations

import streamlit as st

from modules.auth import login_user, register_citizen
from modules.config import DEMO_ADMIN_EMAIL, DEMO_CITIZEN_EMAIL, INDIAN_CITIES, get_secret
from modules.styles import logo_html


def render_auth() -> None:
    if st.session_state.get("user"):
        target = "admin_dashboard" if st.session_state["user"]["role"] == "admin" else "citizen_dashboard"
        st.session_state["page"] = target
        st.rerun()

    left, right = st.columns([5, 6], gap="large")
    with left:
        st.markdown("<div style='height:18px;'></div>", unsafe_allow_html=True)
        st.markdown(logo_html(show_tagline=True, size="lg"), unsafe_allow_html=True)
        st.markdown(
            '<div style="margin-top:1.5rem;">'
            '<span class="cs-badge cs-badge-gemini">✨ Secure Role-Based Access</span>'
            '<h2 style="font-size:1.95rem;font-weight:800;color:#fff;margin:0.85rem 0 0.65rem 0;line-height:1.18;">'
            'Turn neighborhood infrastructure issues into resolved action.</h2>'
            '<p style="color:#94a3b8;font-size:0.9rem;line-height:1.6;">'
            'Whether you are a citizen reporting a pothole or a municipal commissioner tracking '
            'state-wide SLA resolution, CivicSense AI gives you real-time clarity.</p>'
            '<ul style="list-style:none;padding:0;margin:1.2rem 0;color:#cbd5e1;font-size:0.85rem;">'
            '<li style="margin-bottom:8px;">✓ &nbsp;Salted scrypt password hashing (Node.js compatible)</li>'
            '<li style="margin-bottom:8px;">✓ &nbsp;Strict separation of citizen PII from public analytics</li>'
            '<li style="margin-bottom:8px;">✓ &nbsp;AI category triage, priority rules & duplicate detection</li>'
            '</ul></div>',
            unsafe_allow_html=True,
        )
        if st.button("Browse anonymized Public Dashboard →", key="auth_pub_btn"):
            st.session_state["page"] = "public_dashboard"
            st.rerun()

    with right:
        mode = st.session_state.get("auth_mode", "login")
        tab_login, tab_reg = st.tabs(["Sign In", "Citizen Register"])

        with tab_login:
            if mode == "login":
                st.caption("Access your Citizen or Administrator workspace.")
            with st.form("login_form"):
                email = st.text_input(
                    "Email Address *",
                    value=st.session_state.get("prefill_email", ""),
                    placeholder="you@example.in",
                )
                password = st.text_input(
                    "Password *",
                    value=st.session_state.get("prefill_password", ""),
                    type="password",
                    placeholder="Enter your password",
                )
                submitted = st.form_submit_button("Sign In →", type="primary", width='stretch')
                if submitted:
                    user, err = login_user(email, password)
                    if err or not user:
                        st.error(err or "Sign in failed.")
                    else:
                        st.session_state["user"] = user
                        st.session_state.pop("prefill_email", None)
                        st.session_state.pop("prefill_password", None)
                        st.session_state["page"] = "admin_dashboard" if user["role"] == "admin" else "citizen_dashboard"
                        st.toast(f"Welcome back, {user['fullName']}!")
                        st.rerun()

            st.markdown("<div style='font-size:0.68rem;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#94a3b8;text-align:center;margin:12px 0 6px 0;'>Quick Local Demo Fill</div>", unsafe_allow_html=True)
            d1, d2 = st.columns(2)
            with d1:
                if st.button("👤 Citizen Demo", width='stretch', key="fill_citizen"):
                    st.session_state["prefill_email"] = DEMO_CITIZEN_EMAIL
                    st.session_state["prefill_password"] = get_secret("DEMO_CITIZEN_PASSWORD", "Citizen@1234")
                    st.session_state["auth_mode"] = "login"
                    st.rerun()
            with d2:
                if st.button("🛡️ Admin Demo", width='stretch', key="fill_admin"):
                    st.session_state["prefill_email"] = DEMO_ADMIN_EMAIL
                    st.session_state["prefill_password"] = get_secret("DEMO_ADMIN_PASSWORD", "Admin@1234")
                    st.session_state["auth_mode"] = "login"
                    st.rerun()
            st.caption("Tip: Demo credentials are for local testing only. Configure custom passwords via `.streamlit/secrets.toml` or `.env` before deploying publicly.")

        with tab_reg:
            st.caption("Register in seconds to submit and track local civic complaints.")
            city_names = [c["city"] for c in INDIAN_CITIES]
            with st.form("register_form"):
                full_name = st.text_input("Full Name *", placeholder="e.g. Aarav Sharma")
                reg_email = st.text_input("Email Address *", placeholder="you@example.in")
                reg_pw = st.text_input("Password *", type="password", placeholder="Minimum 6 characters")
                r1, r2 = st.columns(2)
                with r1:
                    sel_city = st.selectbox("City", city_names, index=0)
                with r2:
                    phone = st.text_input("Phone (optional)", placeholder="+91 98xxx xxxxx")
                reg_submit = st.form_submit_button("Create Citizen Account →", type="primary", width='stretch')
                if reg_submit:
                    city_info = next((c for c in INDIAN_CITIES if c["city"] == sel_city), INDIAN_CITIES[0])
                    user, err = register_citizen(full_name, reg_email, reg_pw, phone, sel_city, city_info["state"])
                    if err or not user:
                        st.error(err or "Registration failed.")
                    else:
                        st.session_state["user"] = user
                        st.session_state["page"] = "citizen_dashboard"
                        st.toast(f"Account created! Welcome, {user['fullName']}.")
                        st.rerun()
