# CivicSense AI (Python + Streamlit Edition)

### Smart Community Problem Reporting & Analytics Platform

This is the standalone **Python + Streamlit** rebuild of **CivicSense AI**, preserving the original React + Vite + Express project's dark navy & teal theme, SQLite schema, 64 seeded India-wide complaints, AI triage/duplicate/insights engine, role-based Citizen & Administrator portals, and privacy-safe Public Dashboard.

---

## Project Structure

```text
civic-sense-streamlit/
├── app.py                        # Streamlit entry point, sidebar nav & router
├── requirements.txt              # Python dependencies
├── .gitignore                    # Excludes secrets, DB, uploads, __pycache__
├── .env.example                  # Placeholder env template for local runs
├── .streamlit/
│   ├── config.toml               # Dark navy & teal Streamlit theme
│   └── secrets.toml.example      # Placeholder secrets for Streamlit Cloud
├── data/                         # Auto-created civicsense.db on first boot
├── uploads/                      # Uploaded complaint evidence images (ignored by Git)
├── modules/
│   ├── config.py                 # Env/secrets loader & India civic constants
│   ├── db.py                     # SQLite schema (6 tables) & ticket ID generator
│   ├── auth.py                   # Node-compatible scrypt hashing & login/register
│   ├── ai.py                     # Gemini API + transparent Rule-Based Fallback
│   ├── seed.py                   # Idempotent seed (9 depts, 64 complaints)
│   ├── analytics.py              # SQL aggregations (public PII-free, admin, citizen)
│   ├── complaints.py             # CRUD, image uploads, comments, upvotes, notifications
│   ├── styles.py                 # Custom dark navy & teal SaaS CSS + UI badges/KPIs
│   ├── charts.py                 # Interactive Plotly charts
│   ├── india_map.py              # Offline-capable interactive India hotspot map
│   └── components.py             # AI insights panel, duplicate warnings & detail view
└── views/
    ├── landing.py                # SaaS hero, live stats, India map & 3 portals
    ├── auth_view.py              # Sign In, Citizen Register & local demo fill
    ├── public_dashboard.py       # Privacy-safe India-wide open analytics
    ├── citizen_dashboard.py      # Citizen KPIs & recent reports
    ├── citizen_submit.py         # Form, image upload, AI preview & duplicate link
    ├── citizen_complaints.py     # Searchable complaint history & detail timeline
    ├── admin_dashboard.py        # Command center, critical queue & map
    ├── admin_complaints.py       # Multi-filter table, CSV export & workflow updates
    └── admin_analytics.py        # Department SLA benchmarks & deep analytics
```

---

## Run Locally

```bash
cd civic-sense-streamlit
pip install -r requirements.txt
streamlit run app.py --server.port 8502
```

Open **`http://localhost:8502`** in your browser.

### Optional: Enable Live Google Gemini AI

Copy `.env.example` to `.env` and set your own key:

```env
GEMINI_API_KEY=your_real_key_here
GEMINI_MODEL=gemini-2.0-flash
```

When `GEMINI_API_KEY` is blank or unreachable, CivicSense AI automatically runs its transparent **Rule-Based Fallback** engine and clearly labels every AI badge (`Gemini AI` vs `Rule-Based Fallback`).

### Reset Sample Database

```bash
python -m modules.seed --force
```

---

## Deploy to Streamlit Community Cloud

1. Push the `civic-sense-streamlit/` folder to a GitHub repository.
2. Go to **https://share.streamlit.io** → **New app**.
3. Select your repository, branch (`main`), and set **Main file path** to `civic-sense-streamlit/app.py` (or `app.py` if pushed as the repo root).
4. Open **Advanced settings → Secrets** and optionally add values matching `.streamlit/secrets.toml.example` (`GEMINI_API_KEY`, `GEMINI_MODEL`, and optional custom demo passwords).
5. Click **Deploy**!

> **Note on Persistence:** On Streamlit Community Cloud, local SQLite writes are ephemeral across full container reboots. The app automatically initializes and seeds `data/civicsense.db` on startup so it works smoothly out of the box. For permanent multi-user cloud storage, connect a managed PostgreSQL database or Turso/Supabase.

---

## Security Notes

- API keys are read strictly from `st.secrets` or environment variables—never hardcoded or printed in the UI.
- Passwords use salted `scrypt` hashing (`hashlib.scrypt`, compatible with the original Node.js `crypto.scryptSync` format).
- Public Dashboard endpoints strictly aggregate statistics and strip all citizen PII.
- Uploaded files are restricted to `jpg`, `jpeg`, `png`, `webp`, and `gif` up to `5 MB` each (max 4 per complaint).
- Demo passwords are not listed in this public README; configure custom values via `.streamlit/secrets.toml` or `.env` before deploying publicly.
