# CivicSense AI

### Smart Community Problem Reporting & Analytics Platform

CivicSense AI is a full-stack, India-focused civic infrastructure reporting and analytics platform that connects citizens with municipal administrators. Citizens can report local public infrastructure issues with photos and location details, while administrators triage, assign, monitor, and analyze complaints through interactive dashboards, maps, and AI-assisted insights.

---

## Problem Statement

Public infrastructure complaints across Indian cities—such as potholes, water leaks, clogged drains, broken streetlights, and uncollected waste—are often fragmented across phone lines, paper registers, and disconnected portals. This causes:

- **Slow triage:** Municipal teams manually sort urgent safety hazards from routine maintenance requests.
- **Duplicate dispatches:** Multiple citizens report the same issue without knowing a ticket already exists.
- **Limited transparency:** Citizens struggle to track complaint progress, while the public lacks aggregated visibility into resolution rates.
- **Underused data:** Raw complaint logs rarely translate into trend monitoring, geographic hotspot mapping, or department SLA insights.

**CivicSense AI** addresses these challenges with a unified reporting workflow, explainable AI-assisted prioritization, duplicate detection, role-based administration, and privacy-safe public analytics.

---

## Key Features

### 1. Citizen Portal
- Account registration and secure sign-in.
- Guided complaint submission with category selection, description, Indian city/state picker, optional GPS coordinate capture, and drag-and-drop image uploads (up to 4 images, 5 MB each).
- Live **Analyze with AI** draft preview showing suggested category, explainable priority score, summary, and potential nearby duplicates.
- Personal dashboard and searchable complaint history with real-time status timelines, follow-up comments, and in-app notifications.

### 2. Administrator Console
- Protected, role-based command center with national KPI cards and critical-priority escalation queue.
- Multi-filter complaint management table (search, state, category, status, priority, department, and sort order).
- One-click **CSV export** for reporting and offline analysis.
- Slide-over workflow drawer to update status, adjust priority, assign municipal departments and field officers, add resolution notes, and notify citizens automatically.
- Deep-dive analytics page featuring department SLA benchmarks, category breakdowns, trend curves, and interactive map filtering.

### 3. Public Dashboard (Privacy-Safe)
- Open civic transparency view accessible without login.
- Displays aggregated KPIs, 6-month reported-vs-resolved trend charts, category and status distributions, priority mix, state-level leaderboard, and an interactive SVG India hotspot map.
- Strictly excludes private citizen identifiers (names, emails, phone numbers, and exact personal street addresses).

### 4. AI Triage & Analytics Engine
- **Auto-Classification:** Maps complaint text to 10 municipal infrastructure categories and recommends the responsible department.
- **Explainable Priority Scoring:** Assigns `Critical`, `High`, `Medium`, or `Low` severity (0–100) with itemized rule factors (safety hazards, proximity to sensitive sites like schools/hospitals, impact scale, duration, and environmental amplifiers).
- **Duplicate Detection:** Flags nearby matching complaints using Jaccard + cosine text similarity, category/locality overlap, and Haversine geographic distance.
- **Concise Summaries & Aggregated Insights:** Generates one-line complaint summaries and executive analytics insights.
- **Transparent Fallback:** Integrates securely with the **Google Gemini API** on the backend when `GEMINI_API_KEY` is configured in `.env`. When omitted or unavailable, it automatically uses a deterministic **Rule-Based Fallback** engine and clearly labels every output (`Gemini AI` vs `Rule-Based Fallback`).

---

## Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, Vite 6, React Router 6, Tailwind CSS 3, Lucide Icons |
| **Data Visualization** | Recharts (Area, Bar, Donut charts), custom interactive SVG India Map |
| **Backend** | Node.js (ESM), Express.js 4, Helmet, CORS, Cookie Parser, Multer, Zod |
| **Database** | SQLite via Node.js built-in `node:sqlite` (`DatabaseSync`, WAL mode) |
| **Authentication & Security** | Salted `scrypt` password hashing (`node:crypto`), HMAC-SHA256 signed JWTs (`HttpOnly` cookies + Bearer token support), RBAC |
| **AI Integration** | Google Gemini REST API (optional, server-side only) + explainable Rule-Based Fallback |

---

## Project Structure

```text
civic-sense-ai/
├── index.html                  # Single-page HTML shell for Vite + React
├── package.json                # Dependencies and npm scripts
├── vite.config.js              # Vite config & /api, /uploads dev proxy
├── tailwind.config.js          # Dark navy & teal theme configuration
├── postcss.config.js           # PostCSS plugin setup
├── .env.example                # Safe placeholder environment template
├── .gitignore                  # Excludes node_modules, .env, DB, uploads, builds
├── server/
│   ├── index.js                # Express app entry point & SPA static server
│   ├── config.js               # Environment config & domain constants
│   ├── db.js                   # SQLite connection & relational table schema
│   ├── seed.js                 # Idempotent sample dataset generator (64 records)
│   ├── auth.js                 # Password hashing, JWT helpers & RBAC middleware
│   ├── ai.js                   # Gemini API wrapper + rule-based fallback engine
│   ├── analytics.js            # SQL aggregation queries for KPIs & charts
│   └── routes/
│       ├── auth.js             # Register, login, logout, current session
│       ├── complaints.js       # CRUD, image upload, workflow updates, comments
│       ├── ai.js               # AI draft triage, duplicates, insights & status
│       ├── analytics.js        # Public (PII-free), admin, citizen & dept endpoints
│       └── notifications.js    # User notification list & mark-read routes
├── src/
│   ├── main.jsx                # React DOM mount point
│   ├── App.jsx                 # Client-side routes & protected route guards
│   ├── index.css               # Tailwind layers & utility classes
│   ├── api/
│   │   └── client.js           # Fetch wrapper for backend API calls
│   ├── context/
│   │   ├── AuthContext.jsx     # Session state & auth actions
│   │   └── ToastContext.jsx    # Toast notification manager
│   ├── utils/
│   │   ├── constants.js        # Categories, cities, statuses & chart palettes
│   │   └── format.js           # Date/duration formatters & CSV export helper
│   ├── components/
│   │   ├── ui/                 # Logo, Badge, AiBadge, KpiCard, Modal, Skeletons
│   │   ├── layout/             # AppShell (responsive sidebar + header + alerts)
│   │   ├── map/                # Interactive India SVG hotspot map
│   │   ├── charts/             # Recharts analytics components
│   │   ├── ai/                 # AI Insights Panel
│   │   └── complaints/         # Submit form, duplicate warning & detail drawer
│   └── pages/
│       ├── LandingPage.jsx
│       ├── AuthPage.jsx
│       ├── PublicDashboard.jsx
│       ├── CitizenDashboard.jsx
│       ├── CitizenSubmitPage.jsx
│       ├── CitizenComplaintsPage.jsx
│       ├── AdminDashboard.jsx
│       ├── AdminComplaintsPage.jsx
│       └── AdminAnalyticsPage.jsx
└── uploads/
    └── .gitkeep                # Keeps empty folder tracked; ignores user uploads
```

> **Note:** Runtime folders such as `node_modules/`, `dist/`, `data/` (local SQLite DB & `.session_secret`), `.env`, and uploaded images inside `uploads/` are excluded from Git via `.gitignore`.

---

## Installation Instructions

### Prerequisites
- **Node.js** `v22+` (tested with `v24.13.0`, which includes built-in `node:sqlite`)
- **npm** `v10+`
- *(Optional)* A **Google Gemini API key** if you want live LLM responses instead of the built-in rule-based fallback.

### Setup Steps

```bash
# 1. Clone the repository
git clone https://github.com/<your-username>/<your-repo-name>.git
cd <your-repo-name>

# 2. Install dependencies
npm install

# 3. Create your local environment file from the placeholder template
# macOS / Linux:
cp .env.example .env
# Windows PowerShell:
Copy-Item .env.example .env
```

Open `.env` and customize the placeholder values:
- `SESSION_SECRET`: Replace with a strong random secret string (e.g., 64+ random characters).
- `GEMINI_API_KEY`: Leave blank to run in **Rule-Based Fallback** mode, or paste your own Gemini API key to enable live Gemini triage and insights.

> Never commit your `.env` file or real API keys to GitHub.

---

## How to Run Locally

### Development Mode (Frontend + Backend with Live Reload)

```bash
npm run dev
```

- **Frontend (Vite):** `http://localhost:3000`
- **Backend API (Express):** `http://localhost:8000` (proxied automatically via `/api` and `/uploads`)

On first startup, the server automatically creates `data/civicsense.db` and seeds 64 sample India-wide civic complaints across 20 cities and 9 municipal departments.

### Production Build & Single-Server Run

```bash
npm run build
npm start
```

Express serves both the API and the compiled frontend bundle from `dist/` at `http://localhost:8000`.

### Reset Sample Database

```bash
npm run seed
```

### Local Accounts Note

- New **Citizen** accounts can be registered directly via the app UI at `/login?mode=register`.
- For local testing, sample seed accounts are defined locally in `server/seed.js`—passwords are intentionally omitted from this public README. Always change or remove any seeded credentials and configure a strong `SESSION_SECRET` before deploying to a shared or public environment.

---

## Screenshots

> Add your own screenshots inside a `docs/screenshots/` folder and update the links below to showcase the live UI on GitHub.

| Landing Page | Public Dashboard |
| :---: | :---: |
| *Placeholder: `docs/screenshots/landing-page.png`* | *Placeholder: `docs/screenshots/public-dashboard.png`* |

| Citizen Complaint Submission & AI Triage | Administrator Command Center |
| :---: | :---: |
| *Placeholder: `docs/screenshots/citizen-submit.png`* | *Placeholder: `docs/screenshots/admin-dashboard.png`* |

---

## Security & Privacy Highlights

- Passwords hashed with salted `scrypt` (`node:crypto`).
- Signed JWT sessions stored in `HttpOnly` cookies (with Bearer header support).
- Role-based access control separating `citizen` and `admin` API routes.
- Public analytics endpoints aggregate statistics only and strip all personal citizen data.
- Optional `GEMINI_API_KEY` is read strictly on the backend and never exposed to client bundles.
- Image uploads enforce MIME type, extension allowlist, and a 5 MB per-file size limit.

---

## License

This project is shared for educational and portfolio demonstration purposes. Add a license file (such as `MIT`) if you wish to define specific reuse terms.
