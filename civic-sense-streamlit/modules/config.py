"""Configuration, environment/secrets loading, and domain constants for CivicSense AI."""

from __future__ import annotations

import os
from pathlib import Path
from typing import Any

from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = BASE_DIR / "data"
UPLOADS_DIR = BASE_DIR / "uploads"
DB_PATH = DATA_DIR / "civicsense.db"

DATA_DIR.mkdir(parents=True, exist_ok=True)
UPLOADS_DIR.mkdir(parents=True, exist_ok=True)

# Load local .env if present (never committed to Git)
load_dotenv(BASE_DIR / ".env")


def get_secret(key: str, default: str = "") -> str:
    """Safely read a setting from Streamlit secrets first, then environment variables."""
    try:
        import streamlit as st  # Local import avoids hard coupling during CLI tests

        if hasattr(st, "secrets") and key in st.secrets:
            val: Any = st.secrets.get(key, default)
            if val is not None:
                return str(val).strip()
    except Exception:
        # Running outside Streamlit or secrets.toml not configured
        pass
    return str(os.getenv(key, default) or "").strip()


def get_gemini_config() -> tuple[str, str]:
    """Return (api_key, model_name) from secure server-side config without exposing keys."""
    api_key = get_secret("GEMINI_API_KEY", "")
    model = get_secret("GEMINI_MODEL", "gemini-2.0-flash") or "gemini-2.0-flash"
    return api_key, model


MAX_UPLOAD_SIZE_BYTES = 5 * 1024 * 1024  # 5 MB per image
MAX_UPLOADS_PER_COMPLAINT = 4
ALLOWED_IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".gif"}
ALLOWED_IMAGE_MIME_TYPES = {"image/jpeg", "image/png", "image/webp", "image/gif"}

CATEGORIES = [
    "Roads & Potholes",
    "Water Supply",
    "Sanitation & Waste",
    "Street Lighting",
    "Drainage & Flooding",
    "Traffic & Signals",
    "Electricity & Power",
    "Public Safety",
    "Parks & Public Spaces",
    "Noise & Pollution",
]

PRIORITIES = ["Critical", "High", "Medium", "Low"]

STATUSES = [
    "Submitted",
    "Under Review",
    "Assigned",
    "In Progress",
    "Resolved",
    "Rejected",
]

CATEGORY_TO_DEPT_CODE = {
    "Roads & Potholes": "PWD",
    "Water Supply": "WSB",
    "Sanitation & Waste": "SWM",
    "Street Lighting": "ELE",
    "Drainage & Flooding": "SWD",
    "Traffic & Signals": "TRF",
    "Electricity & Power": "ELE",
    "Public Safety": "SAF",
    "Parks & Public Spaces": "PRK",
    "Noise & Pollution": "ENV",
}

INDIAN_CITIES = [
    {"city": "Mumbai", "state": "Maharashtra", "lat": 19.076, "lng": 72.8777},
    {"city": "New Delhi", "state": "Delhi", "lat": 28.6139, "lng": 77.209},
    {"city": "Bengaluru", "state": "Karnataka", "lat": 12.9716, "lng": 77.5946},
    {"city": "Chennai", "state": "Tamil Nadu", "lat": 13.0827, "lng": 80.2707},
    {"city": "Hyderabad", "state": "Telangana", "lat": 17.385, "lng": 78.4867},
    {"city": "Kolkata", "state": "West Bengal", "lat": 22.5726, "lng": 88.3639},
    {"city": "Pune", "state": "Maharashtra", "lat": 18.5204, "lng": 73.8567},
    {"city": "Ahmedabad", "state": "Gujarat", "lat": 23.0225, "lng": 72.5714},
    {"city": "Jaipur", "state": "Rajasthan", "lat": 26.9124, "lng": 75.7873},
    {"city": "Lucknow", "state": "Uttar Pradesh", "lat": 26.8467, "lng": 80.9462},
    {"city": "Kochi", "state": "Kerala", "lat": 9.9312, "lng": 76.2673},
    {"city": "Bhopal", "state": "Madhya Pradesh", "lat": 23.2599, "lng": 77.4126},
    {"city": "Guwahati", "state": "Assam", "lat": 26.1445, "lng": 91.7362},
    {"city": "Chandigarh", "state": "Chandigarh", "lat": 30.7333, "lng": 76.7794},
    {"city": "Patna", "state": "Bihar", "lat": 25.5941, "lng": 85.1376},
    {"city": "Indore", "state": "Madhya Pradesh", "lat": 22.7196, "lng": 75.8577},
    {"city": "Surat", "state": "Gujarat", "lat": 21.1702, "lng": 72.8311},
    {"city": "Nagpur", "state": "Maharashtra", "lat": 21.1458, "lng": 79.0882},
    {"city": "Visakhapatnam", "state": "Andhra Pradesh", "lat": 17.6868, "lng": 83.2185},
    {"city": "Bhubaneswar", "state": "Odisha", "lat": 20.2961, "lng": 85.8245},
    {"city": "Coimbatore", "state": "Tamil Nadu", "lat": 11.0168, "lng": 76.9558},
    {"city": "Thiruvananthapuram", "state": "Kerala", "lat": 8.5241, "lng": 76.9366},
    {"city": "Noida", "state": "Uttar Pradesh", "lat": 28.5355, "lng": 77.391},
    {"city": "Gurugram", "state": "Haryana", "lat": 28.4595, "lng": 77.0266},
    {"city": "Vadodara", "state": "Gujarat", "lat": 22.3072, "lng": 73.1812},
    {"city": "Mysuru", "state": "Karnataka", "lat": 12.2958, "lng": 76.6394},
]

INDIAN_STATES = sorted(
    set(
        [c["state"] for c in INDIAN_CITIES]
        + [
            "Goa",
            "Himachal Pradesh",
            "Jammu & Kashmir",
            "Jharkhand",
            "Manipur",
            "Meghalaya",
            "Punjab",
            "Sikkim",
            "Uttarakhand",
        ]
    )
)

STATUS_CHART_COLORS = {
    "Submitted": "#94a3b8",
    "Under Review": "#38bdf8",
    "Assigned": "#818cf8",
    "In Progress": "#f59e0b",
    "Resolved": "#10b981",
    "Rejected": "#f43f5e",
}

PRIORITY_CHART_COLORS = {
    "Critical": "#f43f5e",
    "High": "#fb923c",
    "Medium": "#f59e0b",
    "Low": "#2dd4bf",
}

DEMO_ADMIN_EMAIL = "admin@civicsense.in"
DEMO_CITIZEN_EMAIL = "aarav.sharma@example.in"
