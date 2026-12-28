"""Citizen Submit Complaint page with live AI triage preview, duplicate detection & photo upload."""

from __future__ import annotations

import streamlit as st

from modules.ai import analyze_complaint, detect_duplicates
from modules.complaints import create_complaint
from modules.config import CATEGORIES, INDIAN_CITIES, INDIAN_STATES
from modules.db import get_connection
from modules.components import render_duplicate_warnings
from modules.styles import ai_badge_html, esc, page_header, priority_badge_html, status_badge_html


def render_citizen_submit(user: dict) -> None:
    page_header(
        "Report a Civic Issue",
        "Submit infrastructure complaints with photo proof, location & live AI triage",
    )

    last_submitted = st.session_state.get("last_submitted_ticket")
    if last_submitted:
        c = last_submitted["complaint"]
        st.markdown(
            f'<div class="cs-card-teal" style="text-align:center;padding:2rem;">'
            f'<div style="font-size:2.4rem;">✅</div>'
            f'<div style="font-family:JetBrains Mono,monospace;color:#5eead4;font-weight:700;margin-top:6px;">Ticket ID: {esc(c["ticketCode"])}</div>'
            f'<h2 style="color:#fff;margin:6px 0;">Complaint Registered Successfully</h2>'
            f'<p style="color:#cbd5e1;font-size:0.88rem;">Routed to <strong>{esc(c.get("departmentName") or "municipal review queue")}</strong></p>'
            f'<div style="margin:12px 0;">{status_badge_html(c["status"])} &nbsp;{priority_badge_html(c["priority"], c["aiPriorityScore"])} &nbsp;{ai_badge_html(c["aiProvider"], c["aiModeLabel"])}</div>'
            f'<p style="color:#99f6e4;font-size:0.84rem;max-width:600px;margin:0 auto;">✨ {esc(c.get("aiSummary") or "")}</p>'
            f'</div>',
            unsafe_allow_html=True,
        )
        b1, b2, _ = st.columns([1.2, 1.2, 1.6])
        with b1:
            if st.button("Track My Complaints →", type="primary", width='stretch'):
                st.session_state.pop("last_submitted_ticket", None)
                st.session_state["page"] = "citizen_complaints"
                st.rerun()
        with b2:
            if st.button("➕ Report Another Issue", width='stretch'):
                st.session_state.pop("last_submitted_ticket", None)
                st.session_state.pop("draft_ai_preview", None)
                st.session_state.pop("draft_duplicates", None)
                st.rerun()
        return

    city_names = [c["city"] for c in INDIAN_CITIES]
    default_city_idx = next(
        (i for i, c in enumerate(INDIAN_CITIES) if c["city"].lower() == (user.get("city") or "").lower()),
        0,
    )

    main_col, side_col = st.columns([2.1, 1], gap="large")
    with main_col:
        title = st.text_input(
            "Issue Title *",
            placeholder="e.g. Deep potholes and open manhole near Indiranagar metro gate",
            key="sub_title",
        )
        description = st.text_area(
            "Detailed Description *",
            height=120,
            placeholder="Describe what happened, how long it has persisted, nearby landmarks (school, hospital, junction), and safety risks...",
            key="sub_desc",
        )
        r1, r2 = st.columns(2)
        with r1:
            cat_choice = st.selectbox("Category (optional — AI can auto-detect)", ["Auto-detect with AI"] + CATEGORIES, key="sub_cat")
        with r2:
            locality = st.text_input("Locality / Ward / Landmark", placeholder="e.g. Koramangala 4th Block", key="sub_loc")

        r3, r4, r5 = st.columns(3)
        with r3:
            sel_city = st.selectbox("City *", city_names, index=default_city_idx, key="sub_city")
            city_info = next((c for c in INDIAN_CITIES if c["city"] == sel_city), INDIAN_CITIES[0])
        with r4:
            def_st_idx = INDIAN_STATES.index(city_info["state"]) if city_info["state"] in INDIAN_STATES else 0
            sel_state = st.selectbox("State / UT *", INDIAN_STATES, index=def_st_idx, key="sub_state")
        with r5:
            pincode = st.text_input("PIN Code", max_chars=6, placeholder="560034", key="sub_pin")

        r6, r7, r8 = st.columns([2, 1, 1])
        with r6:
            address = st.text_input("Street Address / Cross Road", placeholder="Near bus shelter, opposite City Hospital", key="sub_addr")
        with r7:
            lat = st.number_input("Latitude", value=float(city_info["lat"]), format="%.5f", key=f"sub_lat_{sel_city}")
        with r8:
            lng = st.number_input("Longitude", value=float(city_info["lng"]), format="%.5f", key=f"sub_lng_{sel_city}")

        uploaded = st.file_uploader(
            "Supporting Photos (up to 4 images, max 5 MB each — JPG, PNG, WebP, GIF)",
            type=["jpg", "jpeg", "png", "webp", "gif"],
            accept_multiple_files=True,
            key="sub_files",
        )
        if uploaded:
            if len(uploaded) > 4:
                st.warning("Only the first 4 images will be attached.")
                uploaded = uploaded[:4]
            pcols = st.columns(len(uploaded))
            for col, f in zip(pcols, uploaded):
                with col:
                    st.image(f, caption=f.name, width='stretch')

        category_arg = "" if cat_choice == "Auto-detect with AI" else cat_choice

        # Action buttons
        ac1, ac2 = st.columns([1, 1.3])
        with ac1:
            if st.button("✨ Analyze with AI", width='stretch', key="btn_ai_analyze"):
                if len(title.strip()) < 4 and len(description.strip()) < 12:
                    st.error("Please enter a brief title and description first so AI can analyze it.")
                else:
                    with st.spinner("Running AI triage & duplicate check..."):
                        analysis = analyze_complaint(title, description, category_arg, sel_city, sel_state, locality)
                        conn = get_connection()
                        try:
                            dups = detect_duplicates(
                                conn,
                                {
                                    "title": title,
                                    "description": description,
                                    "category": analysis["suggestedCategory"],
                                    "city": sel_city,
                                    "state": sel_state,
                                    "locality": locality,
                                    "latitude": lat,
                                    "longitude": lng,
                                },
                            )
                        finally:
                            conn.close()
                        st.session_state["draft_ai_preview"] = analysis
                        st.session_state["draft_duplicates"] = dups["matches"]
                        st.toast(f"Analyzed via {analysis['aiMeta']['modeLabel']}")

        # Duplicate linking selector if matches were found
        dup_matches = st.session_state.get("draft_duplicates", [])
        selected_dup_id = None
        selected_dup_score = None
        if dup_matches:
            render_duplicate_warnings(dup_matches)
            dup_opts = ["None — submit as a new separate report"] + [
                f"{m['ticketCode']} ({m['similarity']}% match) — {m['title'][:50]}" for m in dup_matches
            ]
            chosen = st.selectbox("Optional: Link as duplicate of an existing ticket", dup_opts, key="sub_dup_link")
            if chosen != dup_opts[0]:
                idx = dup_opts.index(chosen) - 1
                selected_dup_id = dup_matches[idx]["id"]
                selected_dup_score = dup_matches[idx]["similarity"]

        with ac2:
            if st.button("🚀 Submit Civic Report", type="primary", width='stretch', key="btn_submit_report"):
                with st.spinner("Submitting & running AI triage..."):
                    res, err = create_complaint(
                        user=user,
                        title=title,
                        description=description,
                        state=sel_state,
                        city=sel_city,
                        category=category_arg,
                        locality=locality,
                        address=address,
                        pincode=pincode,
                        latitude=lat,
                        longitude=lng,
                        uploaded_files=uploaded,
                        duplicate_of_id=selected_dup_id,
                        duplicate_score=selected_dup_score,
                    )
                if err or not res:
                    st.error(err or "Submission failed.")
                else:
                    st.session_state["last_submitted_ticket"] = res
                    st.session_state.pop("draft_ai_preview", None)
                    st.session_state.pop("draft_duplicates", None)
                    st.toast(f"Complaint {res['complaint']['ticketCode']} submitted!")
                    st.rerun()

    with side_col:
        preview = st.session_state.get("draft_ai_preview")
        st.markdown('<div class="cs-card-teal">', unsafe_allow_html=True)
        if not preview:
            st.markdown(
                '<div style="font-size:0.95rem;font-weight:700;color:#fff;margin-bottom:8px;">✨ AI Triage Preview</div>'
                '<p style="font-size:0.8rem;color:#cbd5e1;line-height:1.5;">Click <strong>Analyze with AI</strong> to preview:</p>'
                '<ul style="list-style:none;padding:0;margin:0;font-size:0.78rem;color:#94a3b8;line-height:1.9;">'
                '<li>✓ Auto-category & confidence</li>'
                '<li>✓ Explainable priority score</li>'
                '<li>✓ Concise ticket summary</li>'
                '<li>✓ Nearby duplicate detection</li>'
                '</ul>',
                unsafe_allow_html=True,
            )
        else:
            meta = preview.get("aiMeta", {})
            st.markdown(
                f'<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;margin-bottom:10px;">'
                f'<strong style="color:#fff;">✨ AI Triage Preview</strong>'
                f'{ai_badge_html(meta.get("provider","rule-based"), meta.get("modeLabel",""))}'
                f'</div>'
                f'<div class="cs-card" style="padding:0.75rem;">'
                f'<div style="font-size:0.72rem;color:#94a3b8;">Suggested Category ({preview["confidence"]}% conf.)</div>'
                f'<div style="font-size:0.95rem;font-weight:700;color:#fff;margin-top:2px;">{esc(preview["suggestedCategory"])}</div>'
                f'</div>'
                f'<div style="display:flex;justify-content:space-between;align-items:center;margin:8px 0 4px 0;">'
                f'<span style="font-size:0.78rem;color:#94a3b8;">Priority Level</span>'
                f'{priority_badge_html(preview["priority"], preview["priorityScore"])}'
                f'</div>',
                unsafe_allow_html=True,
            )
            st.progress(min(100, max(0, int(preview["priorityScore"]))) / 100.0)
            st.caption(preview.get("urgencyTone", ""))
            for f in preview.get("priorityFactors", []):
                st.markdown(
                    f'<div style="display:flex;justify-content:space-between;font-size:0.74rem;color:#cbd5e1;margin-bottom:4px;">'
                    f'<span>{esc(f["label"])}</span>'
                    f'<span style="font-family:JetBrains Mono,monospace;color:#2dd4bf;font-weight:700;">+{f["impact"]}</span>'
                    f'</div>',
                    unsafe_allow_html=True,
                )
            st.info(f"**AI Summary:** {preview.get('summary','')}")
        st.markdown("</div>", unsafe_allow_html=True)
