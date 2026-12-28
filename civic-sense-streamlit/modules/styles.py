"""Custom dark navy & elegant teal SaaS CSS and safe HTML-escaped UI helpers."""

from __future__ import annotations

import html

import streamlit as st

CUSTOM_CSS = """
<style>
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap');

:root {
  --navy-950: #040a14;
  --navy-900: #071121;
  --navy-850: #0a172d;
  --navy-800: #0d1e3a;
  --navy-700: #13294d;
  --teal-300: #5eead4;
  --teal-400: #2dd4bf;
  --teal-500: #14b8a6;
  --teal-600: #0d9488;
}

html, body, [class*="css"] {
  font-family: 'Plus Jakarta Sans', 'Inter', system-ui, -apple-system, sans-serif;
}

.stApp {
  background-color: var(--navy-950);
  background-image:
    radial-gradient(ellipse 80% 50% at 50% -15%, rgba(20, 184, 166, 0.14), transparent 60%),
    radial-gradient(ellipse 60% 40% at 95% 20%, rgba(13, 148, 136, 0.08), transparent 55%);
  background-attachment: fixed;
  color: #e2e8f0;
}

/* Hide default Streamlit footer/decoration */
#MainMenu { visibility: hidden; }
footer { visibility: hidden; }
header[data-testid="stHeader"] {
  background: rgba(4, 10, 20, 0.75);
  backdrop-filter: blur(12px);
  border-bottom: 1px solid rgba(45, 212, 191, 0.10);
}

.block-container {
  padding-top: 1.8rem;
  padding-bottom: 2.5rem;
  max-width: 1440px;
}

/* Sidebar styling */
section[data-testid="stSidebar"] {
  background: linear-gradient(180deg, #071121 0%, #050c19 100%);
  border-right: 1px solid rgba(45, 212, 191, 0.12);
}

section[data-testid="stSidebar"] .stRadio label {
  border-radius: 12px;
  padding: 6px 10px;
  transition: all 0.15s ease;
}

/* Cards & surfaces */
.cs-card {
  background: rgba(10, 23, 45, 0.86);
  border: 1px solid rgba(45, 212, 191, 0.14);
  border-radius: 16px;
  padding: 1.25rem;
  box-shadow: 0 8px 30px rgba(2, 8, 23, 0.45), inset 0 1px 0 rgba(148, 163, 184, 0.08);
  backdrop-filter: blur(10px);
  margin-bottom: 0.75rem;
}

.cs-card-teal {
  background: linear-gradient(135deg, rgba(10, 23, 45, 0.94), rgba(15, 118, 110, 0.16));
  border: 1px solid rgba(45, 212, 191, 0.28);
  border-radius: 16px;
  padding: 1.35rem;
  box-shadow: 0 0 28px rgba(20, 184, 166, 0.14);
  margin-bottom: 0.75rem;
}

.cs-banner-privacy {
  background: rgba(16, 185, 129, 0.07);
  border: 1px solid rgba(52, 211, 153, 0.28);
  border-radius: 14px;
  padding: 0.75rem 1rem;
  font-size: 0.82rem;
  color: #d1fae5;
  margin-bottom: 1rem;
}

/* Hero styling */
.cs-hero-title {
  font-size: clamp(2rem, 4.2vw, 3.35rem);
  font-weight: 800;
  line-height: 1.08;
  letter-spacing: -0.025em;
  color: #ffffff;
  margin: 0.6rem 0 0.8rem 0;
}

.cs-gradient-text {
  background: linear-gradient(135deg, #f0fdfa 0%, #5eead4 48%, #14b8a6 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
}

.cs-hero-sub {
  font-size: 1.02rem;
  color: #cbd5e1;
  line-height: 1.6;
  max-width: 680px;
}

/* KPI Card */
.cs-kpi {
  background: rgba(10, 23, 45, 0.88);
  border: 1px solid rgba(45, 212, 191, 0.16);
  border-radius: 16px;
  padding: 1rem 1.1rem;
  box-shadow: 0 8px 26px rgba(2, 8, 23, 0.42);
  height: 100%;
  transition: transform 0.18s ease, border-color 0.18s ease;
}
.cs-kpi:hover {
  transform: translateY(-2px);
  border-color: rgba(45, 212, 191, 0.38);
}
.cs-kpi-label {
  font-size: 0.68rem;
  font-weight: 700;
  letter-spacing: 0.09em;
  text-transform: uppercase;
  color: #94a3b8;
}
.cs-kpi-value {
  font-family: 'JetBrains Mono', monospace;
  font-size: 1.85rem;
  font-weight: 700;
  color: #ffffff;
  line-height: 1.2;
  margin: 0.35rem 0 0.25rem 0;
}
.cs-kpi-sub {
  font-size: 0.74rem;
  color: #94a3b8;
}
.cs-accent-teal { border-top: 2px solid #2dd4bf; }
.cs-accent-emerald { border-top: 2px solid #10b981; }
.cs-accent-amber { border-top: 2px solid #f59e0b; }
.cs-accent-rose { border-top: 2px solid #f43f5e; }
.cs-accent-sky { border-top: 2px solid #38bdf8; }
.cs-accent-indigo { border-top: 2px solid #818cf8; }

/* Badges */
.cs-badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  border-radius: 999px;
  padding: 2px 9px;
  font-size: 0.7rem;
  font-weight: 600;
  border: 1px solid;
  white-space: nowrap;
}
.cs-badge-gemini { background: rgba(20,184,166,0.16); color: #5eead4; border-color: rgba(45,212,191,0.45); }
.cs-badge-rule { background: rgba(245,158,11,0.12); color: #fde68a; border-color: rgba(251,191,36,0.35); }
.cs-badge-critical { background: rgba(244,63,94,0.16); color: #fda4af; border-color: rgba(244,63,94,0.45); }
.cs-badge-high { background: rgba(249,115,22,0.15); color: #fdba74; border-color: rgba(251,146,60,0.40); }
.cs-badge-medium { background: rgba(245,158,11,0.14); color: #fcd34d; border-color: rgba(251,191,36,0.35); }
.cs-badge-low { background: rgba(20,184,166,0.14); color: #5eead4; border-color: rgba(45,212,191,0.35); }
.cs-badge-resolved { background: rgba(16,185,129,0.16); color: #6ee7b7; border-color: rgba(52,211,153,0.40); }
.cs-badge-progress { background: rgba(245,158,11,0.15); color: #fcd34d; border-color: rgba(251,191,36,0.35); }
.cs-badge-assigned { background: rgba(99,102,241,0.16); color: #c7d2fe; border-color: rgba(129,140,248,0.40); }
.cs-badge-review { background: rgba(14,165,233,0.15); color: #7dd3fc; border-color: rgba(56,189,248,0.35); }
.cs-badge-submitted { background: rgba(100,116,139,0.18); color: #cbd5e1; border-color: rgba(148,163,184,0.35); }
.cs-badge-rejected { background: rgba(244,63,94,0.16); color: #fda4af; border-color: rgba(244,63,94,0.40); }

.cs-chip {
  display: inline-block;
  border-radius: 8px;
  padding: 2px 8px;
  font-size: 0.7rem;
  font-weight: 500;
  background: #0d1e3a;
  border: 1px solid rgba(100, 116, 139, 0.45);
  color: #e2e8f0;
}

.cs-insight {
  border-radius: 14px;
  padding: 1rem;
  border: 1px solid rgba(45, 212, 191, 0.22);
  background: rgba(20, 184, 166, 0.05);
  height: 100%;
  margin-bottom: 0.65rem;
}
.cs-insight-critical { border-color: rgba(244,63,94,0.35); background: rgba(244,63,94,0.06); }
.cs-insight-warning { border-color: rgba(245,158,11,0.35); background: rgba(245,158,11,0.05); }
.cs-insight-positive { border-color: rgba(16,185,129,0.35); background: rgba(16,185,129,0.06); }

/* Primary & Secondary Streamlit Buttons */
.stButton > button[kind="primary"],
.stFormSubmitButton > button[kind="primary"] {
  background: linear-gradient(90deg, #14b8a6 0%, #2dd4bf 100%) !important;
  color: #040a14 !important;
  font-weight: 700 !important;
  border: none !important;
  border-radius: 12px !important;
  box-shadow: 0 0 22px rgba(20, 184, 166, 0.24) !important;
  transition: all 0.15s ease !important;
}
.stButton > button[kind="primary"]:hover,
.stFormSubmitButton > button[kind="primary"]:hover {
  transform: translateY(-1px);
  box-shadow: 0 0 32px rgba(45, 212, 191, 0.36) !important;
}

.stButton > button[kind="secondary"],
.stDownloadButton > button {
  background: rgba(13, 30, 58, 0.9) !important;
  color: #e2e8f0 !important;
  border: 1px solid rgba(45, 212, 191, 0.25) !important;
  border-radius: 12px !important;
  font-weight: 600 !important;
}
.stButton > button[kind="secondary"]:hover,
.stDownloadButton > button:hover {
  border-color: rgba(45, 212, 191, 0.55) !important;
  background: #13294d !important;
}

/* Inputs & Selects */
.stTextInput input, .stTextArea textarea, .stSelectbox div[data-baseweb="select"] > div, .stNumberInput input {
  background-color: #071121 !important;
  border-color: rgba(71, 85, 105, 0.75) !important;
  border-radius: 10px !important;
  color: #f1f5f9 !important;
}

/* Progress bar teal */
.stProgress > div > div > div > div {
  background: linear-gradient(90deg, #14b8a6, #10b981) !important;
}

/* Responsive tweaks */
@media (max-width: 768px) {
  .block-container {
    padding-left: 0.9rem;
    padding-right: 0.9rem;
  }
  .cs-kpi-value {
    font-size: 1.45rem;
  }
}
</style>
"""


def inject_css() -> None:
    st.markdown(CUSTOM_CSS, unsafe_allow_html=True)


def esc(value: object) -> str:
    return html.escape("" if value is None else str(value))


def logo_html(show_tagline: bool = True, size: str = "md") -> str:
    icon_px = 38 if size == "lg" else 30 if size == "sm" else 34
    title_px = "1.35rem" if size == "lg" else "1rem" if size == "sm" else "1.15rem"
    tagline = (
        '<div style="font-size:0.62rem;letter-spacing:0.14em;text-transform:uppercase;color:#94a3b8;font-weight:600;">India Civic Intelligence</div>'
        if show_tagline
        else ""
    )
    return (
        f'<div style="display:flex;align-items:center;gap:10px;margin-bottom:6px;">'
        f'<div style="width:{icon_px}px;height:{icon_px}px;border-radius:10px;'
        f'background:linear-gradient(135deg,#0d1e3a,#040a14);border:1px solid rgba(45,212,191,0.4);'
        f'display:flex;align-items:center;justify-content:center;flex-shrink:0;">'
        f'<svg width="22" height="22" viewBox="0 0 32 32" fill="none">'
        f'<path d="M16 3L27 9.2V22.8L16 29L5 22.8V9.2L16 3Z" stroke="#2dd4bf" stroke-width="2.2" stroke-linejoin="round"/>'
        f'<circle cx="16" cy="16" r="4.2" fill="#14b8a6"/>'
        f'</svg></div>'
        f'<div style="line-height:1.15;">'
        f'<div style="font-size:{title_px};font-weight:800;color:#fff;letter-spacing:-0.02em;">'
        f'CivicSense <span style="color:#2dd4bf;">AI</span></div>{tagline}</div></div>'
    )


def ai_badge_html(provider: str = "rule-based", mode_label: str = "") -> str:
    is_gem = provider == "gemini"
    cls = "cs-badge-gemini" if is_gem else "cs-badge-rule"
    icon = "✨" if is_gem else "⚙️"
    label = mode_label or ("Gemini AI" if is_gem else "Rule-Based Fallback")
    return f'<span class="cs-badge {cls}">{icon} {esc(label)}</span>'


def priority_badge_html(priority: str, score: int | None = None) -> str:
    cls_map = {
        "Critical": "cs-badge-critical",
        "High": "cs-badge-high",
        "Medium": "cs-badge-medium",
        "Low": "cs-badge-low",
    }
    cls = cls_map.get(priority, "cs-badge-low")
    suffix = f" · {score}" if score is not None else ""
    return f'<span class="cs-badge {cls}">{esc(priority)}{esc(suffix)}</span>'


def status_badge_html(status: str) -> str:
    cls_map = {
        "Resolved": "cs-badge-resolved",
        "In Progress": "cs-badge-progress",
        "Assigned": "cs-badge-assigned",
        "Under Review": "cs-badge-review",
        "Rejected": "cs-badge-rejected",
    }
    cls = cls_map.get(status, "cs-badge-submitted")
    return f'<span class="cs-badge {cls}">● {esc(status)}</span>'


def kpi_card_html(
    label: str,
    value: object,
    subtext: str = "",
    accent: str = "teal",
    delta: int | None = None,
    delta_label: str = "",
) -> str:
    delta_html = ""
    if delta is not None:
        d_color = "#6ee7b7" if delta >= 0 else "#fda4af"
        sign = "+" if delta >= 0 else ""
        delta_html = f'<span style="color:{d_color};font-weight:700;float:right;">{sign}{delta} {esc(delta_label)}</span>'
    return (
        f'<div class="cs-kpi cs-accent-{esc(accent)}">'
        f'<div class="cs-kpi-label">{esc(label)}</div>'
        f'<div class="cs-kpi-value">{esc(value)}</div>'
        f'<div class="cs-kpi-sub">{esc(subtext)}{delta_html}</div>'
        f'</div>'
    )


def page_header(title: str, subtitle: str = "") -> None:
    sub_html = f'<p style="color:#94a3b8;font-size:0.88rem;margin:0.2rem 0 0 0;">{esc(subtitle)}</p>' if subtitle else ""
    st.markdown(
        f'<div style="margin-bottom:1.15rem;padding-bottom:0.75rem;border-bottom:1px solid rgba(51,65,85,0.6);">'
        f'<h1 style="font-size:1.6rem;font-weight:800;color:#fff;margin:0;letter-spacing:-0.02em;">{esc(title)}</h1>'
        f'{sub_html}</div>',
        unsafe_allow_html=True,
    )
