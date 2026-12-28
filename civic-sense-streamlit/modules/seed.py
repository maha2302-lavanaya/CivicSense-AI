"""Idempotent database seeding with 9 departments, demo accounts, and 64 India-wide complaints."""

from __future__ import annotations

import json
import math
from datetime import datetime, timedelta, timezone
from typing import Any

from modules.ai import classify_rule_based
from modules.auth import hash_password
from modules.config import (
    CATEGORY_TO_DEPT_CODE,
    DEMO_ADMIN_EMAIL,
    DEMO_CITIZEN_EMAIL,
    get_secret,
)
from modules.db import get_connection, init_schema

DEPARTMENTS = [
    {"code": "PWD", "name": "Roads & PWD", "description": "Potholes, resurfacing, footpaths, and road engineering.", "sla_hours": 72, "contact_email": "pwd@civicsense.gov.in"},
    {"code": "WSB", "name": "Water & Sewerage Board", "description": "Drinking water supply, pipeline leaks, and contamination checks.", "sla_hours": 36, "contact_email": "water@civicsense.gov.in"},
    {"code": "SWM", "name": "Sanitation & SWM", "description": "Garbage collection, waste dumps, sweeping, and public hygiene.", "sla_hours": 24, "contact_email": "swm@civicsense.gov.in"},
    {"code": "ELE", "name": "Street Lighting & Electrical", "description": "Streetlights, exposed wiring, transformers, and power poles.", "sla_hours": 24, "contact_email": "electrical@civicsense.gov.in"},
    {"code": "SWD", "name": "Storm Water Drainage", "description": "Clogged drains, waterlogging, culverts, and monsoon readiness.", "sla_hours": 48, "contact_email": "drainage@civicsense.gov.in"},
    {"code": "TRF", "name": "Traffic & Transport", "description": "Traffic signals, road signage, crossings, and congestion hotspots.", "sla_hours": 48, "contact_email": "traffic@civicsense.gov.in"},
    {"code": "PRK", "name": "Parks & Horticulture", "description": "Public parks, playgrounds, benches, and avenue tree pruning.", "sla_hours": 96, "contact_email": "parks@civicsense.gov.in"},
    {"code": "SAF", "name": "Public Safety & Enforcement", "description": "Hazard barriers, stray dog mitigation, and structural safety.", "sla_hours": 24, "contact_email": "safety@civicsense.gov.in"},
    {"code": "ENV", "name": "Environment & Pollution", "description": "Noise violations, open waste burning, and air/dust compliance.", "sla_hours": 48, "contact_email": "environment@civicsense.gov.in"},
]

CITIES = [
    {"city": "Mumbai", "state": "Maharashtra", "lat": 19.076, "lng": 72.8777, "localities": ["Andheri West", "Bandra East", "Dadar", "Powai", "Borivali"], "pin": "400053"},
    {"city": "New Delhi", "state": "Delhi", "lat": 28.6139, "lng": 77.209, "localities": ["Dwarka Sector 12", "Lajpat Nagar", "Rohini Sector 7", "Karol Bagh", "Vasant Kunj"], "pin": "110075"},
    {"city": "Bengaluru", "state": "Karnataka", "lat": 12.9716, "lng": 77.5946, "localities": ["Koramangala", "Whitefield", "Indiranagar", "HSR Layout", "Electronic City"], "pin": "560034"},
    {"city": "Chennai", "state": "Tamil Nadu", "lat": 13.0827, "lng": 80.2707, "localities": ["Velachery", "T. Nagar", "Adyar", "Anna Nagar", "Tambaram"], "pin": "600042"},
    {"city": "Hyderabad", "state": "Telangana", "lat": 17.385, "lng": 78.4867, "localities": ["Madhapur", "Gachibowli", "Kukatpally", "Banjara Hills", "Secunderabad"], "pin": "500081"},
    {"city": "Kolkata", "state": "West Bengal", "lat": 22.5726, "lng": 88.3639, "localities": ["Salt Lake Sector V", "Ballygunge", "Howrah Station Rd", "Park Street", "New Town"], "pin": "700091"},
    {"city": "Pune", "state": "Maharashtra", "lat": 18.5204, "lng": 73.8567, "localities": ["Hinjewadi", "Kothrud", "Wakad", "Viman Nagar", "Baner"], "pin": "411057"},
    {"city": "Ahmedabad", "state": "Gujarat", "lat": 23.0225, "lng": 72.5714, "localities": ["Navrangpura", "Satellite", "Maninagar", "SG Highway", "Bopal"], "pin": "380009"},
    {"city": "Jaipur", "state": "Rajasthan", "lat": 26.9124, "lng": 75.7873, "localities": ["Malviya Nagar", "Vaishali Nagar", "Mansarovar", "C-Scheme", "Tonk Road"], "pin": "302017"},
    {"city": "Lucknow", "state": "Uttar Pradesh", "lat": 26.8467, "lng": 80.9462, "localities": ["Gomti Nagar", "Hazratganj", "Indira Nagar", "Aliganj", "Alambagh"], "pin": "226010"},
    {"city": "Kochi", "state": "Kerala", "lat": 9.9312, "lng": 76.2673, "localities": ["Edappally", "Kakkanad", "Fort Kochi", "Vyttila", "MG Road"], "pin": "682024"},
    {"city": "Bhopal", "state": "Madhya Pradesh", "lat": 23.2599, "lng": 77.4126, "localities": ["Arera Colony", "MP Nagar", "Kolar Road", "Habibganj", "Shahpura"], "pin": "462016"},
    {"city": "Guwahati", "state": "Assam", "lat": 26.1445, "lng": 91.7362, "localities": ["GS Road", "Dispur", "Panbazar", "Zoo Road", "Maligaon"], "pin": "781005"},
    {"city": "Chandigarh", "state": "Chandigarh", "lat": 30.7333, "lng": 76.7794, "localities": ["Sector 17", "Sector 22", "Sector 35", "Sector 43", "Manimajra"], "pin": "160017"},
    {"city": "Patna", "state": "Bihar", "lat": 25.5941, "lng": 85.1376, "localities": ["Kankarbagh", "Boring Road", "Bailey Road", "Rajendra Nagar", "Patliputra"], "pin": "800020"},
    {"city": "Indore", "state": "Madhya Pradesh", "lat": 22.7196, "lng": 75.8577, "localities": ["Vijay Nagar", "Palasia", "Bhawarkua", "Rajwada", "AB Road"], "pin": "452010"},
    {"city": "Surat", "state": "Gujarat", "lat": 21.1702, "lng": 72.8311, "localities": ["Adajan", "Vesu", "Varachha", "Athwa", "Katargam"], "pin": "395009"},
    {"city": "Nagpur", "state": "Maharashtra", "lat": 21.1458, "lng": 79.0882, "localities": ["Dharampeth", "Sitabuldi", "Wardha Road", "Manish Nagar", "Sadar"], "pin": "440010"},
    {"city": "Visakhapatnam", "state": "Andhra Pradesh", "lat": 17.6868, "lng": 83.2185, "localities": ["MVP Colony", "Gajuwaka", "Madhurawada", "Dwaraka Nagar", "Rushikonda"], "pin": "530017"},
    {"city": "Bhubaneswar", "state": "Odisha", "lat": 20.2961, "lng": 85.8245, "localities": ["Patia", "Saheed Nagar", "Nayapalli", "Khandagiri", "Chandrasekharpur"], "pin": "751024"},
]

TEMPLATES = [
    {"category": "Roads & Potholes", "title": "Deep potholes on main arterial road causing accidents", "description": "Multiple deep potholes have developed along the main road near the primary school and bus stop, causing two-wheelers to skid daily since last two weeks.", "statuses": ["Resolved", "In Progress", "Assigned", "Submitted"]},
    {"category": "Roads & Potholes", "title": "Open manhole without safety barricade on footpath", "description": "An open manhole cover is missing right beside the busy pedestrian crossing near the hospital gate. Extremely dangerous at night for elderly citizens.", "statuses": ["Resolved", "In Progress", "Under Review"]},
    {"category": "Water Supply", "title": "Contaminated muddy drinking water from morning supply", "description": "Households across the entire sector are receiving foul-smelling muddy drinking water for the past 4 days, likely due to sewage mixing into a leaking pipeline.", "statuses": ["In Progress", "Assigned", "Resolved"]},
    {"category": "Water Supply", "title": "Main water pipeline burst flooding lane", "description": "A major drinking water pipeline burst early morning causing massive water wastage and low pressure across surrounding apartments.", "statuses": ["Resolved", "In Progress"]},
    {"category": "Sanitation & Waste", "title": "Uncollected overflowing garbage dump near market", "description": "Municipal waste collection van has not arrived for 5 days. Overflowing garbage dump is causing severe foul smell and stray cattle hazard.", "statuses": ["Resolved", "Resolved", "Assigned", "Submitted"]},
    {"category": "Sanitation & Waste", "title": "Illegal construction debris dumped on public road", "description": "Large piles of concrete debris and plastic waste are blocking half the lane and obstructing daily school bus movement.", "statuses": ["Resolved", "Under Review", "Assigned"]},
    {"category": "Street Lighting", "title": "Stretch of 14 streetlights non-functional causing pitch dark road", "description": "The entire stretch leading to the metro station has had no street lighting for over 10 days, making evening commutes unsafe for women and students.", "statuses": ["Resolved", "In Progress", "Assigned"]},
    {"category": "Street Lighting", "title": "Flickering LED lamp post near residential junction", "description": "Two streetlight poles are flickering intermittently and one lamp glass cover hangs loosely above the footpath.", "statuses": ["Resolved", "Submitted"]},
    {"category": "Drainage & Flooding", "title": "Blocked storm water drain causing severe waterlogging", "description": "Choked drainage culverts have caused stagnant rainwater up to knee height across the main intersection, triggering traffic jams and mosquito breeding.", "statuses": ["In Progress", "Resolved", "Assigned", "Submitted"]},
    {"category": "Drainage & Flooding", "title": "Overflowing sewer line entering residential lane", "description": "Dirty sewer water is overflowing continuously from the chamber behind the community park, creating a severe hygiene crisis for residents.", "statuses": ["Resolved", "In Progress", "Under Review"]},
    {"category": "Traffic & Signals", "title": "Traffic signal not working at four-way junction", "description": "The main traffic light at the busy four-way intersection has been completely dead since yesterday morning, creating severe peak-hour gridlock.", "statuses": ["Resolved", "In Progress", "Assigned"]},
    {"category": "Traffic & Signals", "title": "Faded zebra crossing and missing school zone signage", "description": "Vehicles speed past the school gate because both the zebra crossing paint and warning signboards have worn away completely.", "statuses": ["Resolved", "Under Review", "Submitted"]},
    {"category": "Electricity & Power", "title": "Sparking exposed live wire hanging over footpath", "description": "A dangling live wire from an overloaded electric pole is sparking periodically after rain showers. Urgent life-threatening hazard near the bus shelter.", "statuses": ["In Progress", "Resolved", "Submitted"]},
    {"category": "Electricity & Power", "title": "Frequent voltage fluctuations damaging appliances", "description": "The local transformer has been tripping repeatedly every evening with severe voltage fluctuation affecting the entire colony.", "statuses": ["Resolved", "Assigned", "Under Review"]},
    {"category": "Public Safety", "title": "Leaning old tree branch threatening power lines and commuters", "description": "A heavy cracked tree branch hangs dangerously over the main carriageway and could collapse during strong winds.", "statuses": ["Resolved", "In Progress", "Submitted"]},
    {"category": "Public Safety", "title": "Rising stray dog bite incidents near evening park", "description": "Multiple dog bite incidents were reported this week near the colony entrance; residents request humane sterilization and safety patrol.", "statuses": ["Under Review", "Assigned", "Resolved"]},
    {"category": "Parks & Public Spaces", "title": "Broken playground swings and overgrown jogging track", "description": "Community park benches and kids playground swings are rusted and broken with overgrown bushes blocking the walking track.", "statuses": ["Resolved", "Resolved", "Assigned"]},
    {"category": "Noise & Pollution", "title": "Open garbage burning creating toxic evening smoke", "description": "Waste is being burned openly along the boundary wall almost every evening, releasing thick toxic smoke affecting nearby homes and asthma patients.", "statuses": ["Resolved", "In Progress", "Submitted"]},
    {"category": "Noise & Pollution", "title": "Late-night construction noise exceeding permissible limits", "description": "Heavy drilling and generator noise continues past midnight in a residential zone, disturbing elderly citizens and students preparing for exams.", "statuses": ["Under Review", "Resolved", "Assigned"]},
]

OFFICERS = [
    "R. Kulkarni", "S. Iyer", "M. Verma", "P. Nair", "A. Chatterjee",
    "K. Reddy", "N. Patel", "D. Joshi", "V. Deshmukh", "T. Sengupta",
]


def _make_prng(seed: int):
    state = seed % 2147483647
    if state <= 0:
        state += 2147483646

    def next_rand() -> float:
        nonlocal state
        state = (state * 16807) % 2147483647
        return (state - 1) / 2147483646.0

    return next_rand


def seed_database(force: bool = False) -> dict[str, Any]:
    """Ensure SQLite schema exists and seed realistic India-wide demo records on first run."""
    conn = get_connection()
    try:
        init_schema(conn)
        existing = int(conn.execute("SELECT COUNT(*) AS cnt FROM complaints").fetchone()["cnt"])
        if existing > 0 and not force:
            return {"seeded": False, "complaints": existing}

        if force:
            conn.executescript(
                """
                DELETE FROM notifications;
                DELETE FROM complaint_updates;
                DELETE FROM complaint_images;
                DELETE FROM complaints;
                DELETE FROM users;
                DELETE FROM departments;
                DELETE FROM sqlite_sequence WHERE name IN ('notifications','complaint_updates','complaint_images','complaints','users','departments');
                """
            )

        for d in DEPARTMENTS:
            conn.execute(
                """
                INSERT OR IGNORE INTO departments (code, name, description, sla_hours, contact_email)
                VALUES (?, ?, ?, ?, ?)
                """,
                (d["code"], d["name"], d["description"], d["sla_hours"], d["contact_email"]),
            )
        dept_rows = conn.execute("SELECT id, code, name FROM departments").fetchall()
        dept_by_code = {r["code"]: dict(r) for r in dept_rows}

        # Allow overriding demo passwords cleanly via Streamlit secrets or .env
        admin_pw = get_secret("DEMO_ADMIN_PASSWORD", "Admin@1234")
        citizen_pw = get_secret("DEMO_CITIZEN_PASSWORD", "Citizen@1234")

        conn.execute(
            """
            INSERT OR IGNORE INTO users (full_name, email, password_hash, role, phone, city, state, department_id)
            VALUES (?, ?, ?, 'admin', ?, ?, ?, ?)
            """,
            (
                "Ananya Deshmukh",
                DEMO_ADMIN_EMAIL,
                hash_password(admin_pw),
                "+91 98200 11223",
                "New Delhi",
                "Delhi",
                dept_by_code.get("PWD", {}).get("id"),
            ),
        )

        citizens = [
            ("Aarav Sharma", DEMO_CITIZEN_EMAIL, "+91 98111 22334", "Mumbai", "Maharashtra"),
            ("Priya Nair", "priya.nair@example.in", "+91 98450 33445", "Bengaluru", "Karnataka"),
            ("Rohan Kulkarni", "rohan.k@example.in", "+91 98231 44556", "Pune", "Maharashtra"),
            ("Meera Iyer", "meera.iyer@example.in", "+91 98401 55667", "Chennai", "Tamil Nadu"),
            ("Kabir Verma", "kabir.verma@example.in", "+91 98102 66778", "New Delhi", "Delhi"),
            ("Sneha Chatterjee", "sneha.c@example.in", "+91 98301 77889", "Kolkata", "West Bengal"),
        ]
        citizen_hash = hash_password(citizen_pw)
        for name, email, phone, city, state in citizens:
            conn.execute(
                """
                INSERT OR IGNORE INTO users (full_name, email, password_hash, role, phone, city, state)
                VALUES (?, ?, ?, 'citizen', ?, ?, ?)
                """,
                (name, email, citizen_hash, phone, city, state),
            )

        citizen_rows = [dict(r) for r in conn.execute("SELECT id, full_name FROM users WHERE role = 'citizen'").fetchall()]
        admin_row = dict(conn.execute("SELECT id, full_name FROM users WHERE role = 'admin' LIMIT 1").fetchone())

        rand = _make_prng(20260421)
        now = datetime.now(timezone.utc)
        total_complaints = 64
        created_ids: list[int] = []
        dup_refs: dict[str, int] = {}

        for i in range(total_complaints):
            city_info = CITIES[i % len(CITIES)]
            tmpl = TEMPLATES[math.floor(rand() * len(TEMPLATES))]
            locality = city_info["localities"][math.floor(rand() * len(city_info["localities"]))]
            citizen = citizen_rows[math.floor(rand() * len(citizen_rows))]

            days_ago = math.floor((rand() ** 0.72) * 165)
            hrs_ago = math.floor(rand() * 14)
            created_dt = now - timedelta(days=days_ago, hours=hrs_ago)

            status = tmpl["statuses"][math.floor(rand() * len(tmpl["statuses"]))]
            is_resolved = status == "Resolved"
            res_hours = 10 + math.floor(rand() * 98)
            resolved_dt = min(now - timedelta(hours=1), created_dt + timedelta(hours=res_hours)) if is_resolved else None
            updated_dt = resolved_dt if resolved_dt else min(now - timedelta(minutes=30), created_dt + timedelta(hours=math.floor(rand() * 48 + 2)))

            lat_j = (rand() - 0.5) * 0.08
            lng_j = (rand() - 0.5) * 0.08
            title = f"{tmpl['title']} — {locality}"
            desc = f"{tmpl['description']} Reported location: near {locality}, {city_info['city']}, {city_info['state']}."
            analysis = classify_rule_based(title, desc, tmpl["category"])
            dept = dept_by_code.get(CATEGORY_TO_DEPT_CODE.get(tmpl["category"], "PWD"))
            officer = OFFICERS[math.floor(rand() * len(OFFICERS))] if status in {"Assigned", "In Progress", "Resolved"} else None

            dup_of_id = None
            dup_score = None
            dup_key = f"{city_info['city']}:{tmpl['category']}"
            if dup_key in dup_refs and len(created_ids) > 10 and i % 19 == 0:
                dup_of_id = dup_refs[dup_key]
                dup_score = 72 + math.floor(rand() * 18)

            ticket_code = f"CS-{created_dt.year}-{i + 1:05d}"
            res_note = (
                f"Field crew from {dept['name'] if dept else 'Municipal Team'} inspected {locality}, completed corrective repair, and verified site clearance with photo log."
                if is_resolved
                else None
            )

            cur = conn.execute(
                """
                INSERT INTO complaints (
                  ticket_code, citizen_id, title, description, category, ai_suggested_category,
                  priority, ai_priority_score, ai_priority_factors, ai_summary, ai_analysis_json, ai_provider,
                  status, state, city, locality, address, pincode, latitude, longitude,
                  department_id, assigned_officer, resolution_note, duplicate_of_id, duplicate_score, upvotes,
                  created_at, updated_at, resolved_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    ticket_code, citizen["id"], title, desc, tmpl["category"], analysis["suggestedCategory"],
                    analysis["priority"], analysis["priorityScore"], json.dumps(analysis["priorityFactors"]),
                    analysis["summary"], json.dumps(analysis), "rule-based",
                    status, city_info["state"], city_info["city"], locality,
                    f"{locality} Main Cross, {city_info['city']}", city_info["pin"],
                    round(city_info["lat"] + lat_j, 5), round(city_info["lng"] + lng_j, 5),
                    dept["id"] if dept else None, officer, res_note, dup_of_id, dup_score,
                    math.floor(rand() * 34) + 1,
                    created_dt.isoformat(), updated_dt.isoformat(),
                    resolved_dt.isoformat() if resolved_dt else None,
                ),
            )
            cid = int(cur.lastrowid)
            created_ids.append(cid)
            dup_refs.setdefault(dup_key, cid)

            conn.execute(
                """
                INSERT INTO complaint_updates (complaint_id, actor_id, actor_role, actor_name, status_from, status_to, message, is_public, created_at)
                VALUES (?, ?, 'citizen', ?, NULL, 'Submitted', ?, 1, ?)
                """,
                (cid, citizen["id"], citizen["full_name"], f"Complaint registered by citizen for {locality}, {city_info['city']}. AI triaged as {analysis['priority']} priority ({analysis['priorityScore']}/100).", created_dt.isoformat()),
            )
            if status != "Submitted":
                rev_dt = min(updated_dt, created_dt + timedelta(hours=4))
                conn.execute(
                    """
                    INSERT INTO complaint_updates (complaint_id, actor_id, actor_role, actor_name, status_from, status_to, message, is_public, created_at)
                    VALUES (?, ?, 'admin', ?, 'Submitted', 'Under Review', ?, 1, ?)
                    """,
                    (cid, admin_row["id"], admin_row["full_name"], f"Routed to {dept['name'] if dept else 'Municipal Desk'} for verification and SLA scheduling.", rev_dt.isoformat()),
                )
            if status in {"Assigned", "In Progress", "Resolved"}:
                asg_dt = min(updated_dt, created_dt + timedelta(hours=10))
                conn.execute(
                    """
                    INSERT INTO complaint_updates (complaint_id, actor_id, actor_role, actor_name, status_from, status_to, message, is_public, created_at)
                    VALUES (?, ?, 'admin', ?, 'Under Review', 'Assigned', ?, 1, ?)
                    """,
                    (cid, admin_row["id"], admin_row["full_name"], f"Assigned to field officer {officer} ({dept['name'] if dept else 'Department Team'}).", asg_dt.isoformat()),
                )
            if status in {"In Progress", "Resolved"}:
                prg_dt = min(updated_dt, created_dt + timedelta(hours=22))
                conn.execute(
                    """
                    INSERT INTO complaint_updates (complaint_id, actor_id, actor_role, actor_name, status_from, status_to, message, is_public, created_at)
                    VALUES (?, ?, 'admin', ?, 'Assigned', 'In Progress', ?, 1, ?)
                    """,
                    (cid, admin_row["id"], admin_row["full_name"], f"Inspection team dispatched to {locality}. Work order actively underway.", prg_dt.isoformat()),
                )
            if is_resolved and resolved_dt:
                conn.execute(
                    """
                    INSERT INTO complaint_updates (complaint_id, actor_id, actor_role, actor_name, status_from, status_to, message, is_public, created_at)
                    VALUES (?, ?, 'admin', ?, 'In Progress', 'Resolved', ?, 1, ?)
                    """,
                    (cid, admin_row["id"], admin_row["full_name"], res_note, resolved_dt.isoformat()),
                )

            if citizen["id"] == citizen_rows[0]["id"]:
                conn.execute(
                    """
                    INSERT INTO notifications (user_id, complaint_id, ticket_code, title, message, type, is_read, created_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        citizen["id"], cid, ticket_code,
                        f"Status updated to {status}",
                        f'Your report "{title[:56]}" is now {status}.',
                        "resolved" if is_resolved else "status",
                        0 if is_resolved else 1,
                        updated_dt.isoformat(),
                    ),
                )

        conn.commit()
        return {"seeded": True, "complaints": total_complaints}
    finally:
        conn.close()


if __name__ == "__main__":
    import sys

    force_flag = "--force" in sys.argv
    print("[CivicSense Streamlit Seed]", seed_database(force=force_flag))
