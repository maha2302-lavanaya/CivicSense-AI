"""SQLite database initialization and connection management (matches original 6-table schema)."""

from __future__ import annotations

import sqlite3
from datetime import datetime
from pathlib import Path

from modules.config import DB_PATH


def get_connection(db_path: Path | None = None) -> sqlite3.Connection:
    """Open a SQLite connection configured with row factory, WAL mode, and foreign keys."""
    target = Path(db_path or DB_PATH)
    target.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(target), check_same_thread=False, timeout=10.0)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode = WAL;")
    conn.execute("PRAGMA foreign_keys = ON;")
    conn.execute("PRAGMA busy_timeout = 5000;")
    return conn


def init_schema(conn: sqlite3.Connection | None = None) -> None:
    """Create all CivicSense AI tables and indexes if they do not already exist."""
    owns_conn = conn is None
    db = conn or get_connection()
    try:
        db.executescript(
            """
            CREATE TABLE IF NOT EXISTS departments (
              id INTEGER PRIMARY KEY AUTOINCREMENT,
              code TEXT NOT NULL UNIQUE,
              name TEXT NOT NULL,
              description TEXT,
              sla_hours INTEGER NOT NULL DEFAULT 72,
              contact_email TEXT
            );

            CREATE TABLE IF NOT EXISTS users (
              id INTEGER PRIMARY KEY AUTOINCREMENT,
              full_name TEXT NOT NULL,
              email TEXT NOT NULL UNIQUE,
              password_hash TEXT NOT NULL,
              role TEXT NOT NULL CHECK(role IN ('citizen', 'admin')) DEFAULT 'citizen',
              phone TEXT,
              city TEXT,
              state TEXT,
              department_id INTEGER,
              created_at TEXT NOT NULL DEFAULT (datetime('now')),
              FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE SET NULL
            );

            CREATE TABLE IF NOT EXISTS complaints (
              id INTEGER PRIMARY KEY AUTOINCREMENT,
              ticket_code TEXT NOT NULL UNIQUE,
              citizen_id INTEGER NOT NULL,
              title TEXT NOT NULL,
              description TEXT NOT NULL,
              category TEXT NOT NULL,
              ai_suggested_category TEXT,
              priority TEXT NOT NULL CHECK(priority IN ('Critical', 'High', 'Medium', 'Low')) DEFAULT 'Medium',
              ai_priority_score INTEGER DEFAULT 50,
              ai_priority_factors TEXT,
              ai_summary TEXT,
              ai_analysis_json TEXT,
              ai_provider TEXT NOT NULL DEFAULT 'rule-based',
              status TEXT NOT NULL CHECK(status IN ('Submitted', 'Under Review', 'Assigned', 'In Progress', 'Resolved', 'Rejected')) DEFAULT 'Submitted',
              state TEXT NOT NULL,
              city TEXT NOT NULL,
              locality TEXT,
              address TEXT,
              pincode TEXT,
              latitude REAL,
              longitude REAL,
              department_id INTEGER,
              assigned_officer TEXT,
              resolution_note TEXT,
              duplicate_of_id INTEGER,
              duplicate_score INTEGER,
              upvotes INTEGER NOT NULL DEFAULT 0,
              created_at TEXT NOT NULL DEFAULT (datetime('now')),
              updated_at TEXT NOT NULL DEFAULT (datetime('now')),
              resolved_at TEXT,
              FOREIGN KEY (citizen_id) REFERENCES users(id) ON DELETE CASCADE,
              FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE SET NULL,
              FOREIGN KEY (duplicate_of_id) REFERENCES complaints(id) ON DELETE SET NULL
            );

            CREATE TABLE IF NOT EXISTS complaint_images (
              id INTEGER PRIMARY KEY AUTOINCREMENT,
              complaint_id INTEGER NOT NULL,
              file_name TEXT NOT NULL,
              original_name TEXT NOT NULL,
              mime_type TEXT NOT NULL,
              file_size INTEGER NOT NULL,
              url TEXT NOT NULL,
              created_at TEXT NOT NULL DEFAULT (datetime('now')),
              FOREIGN KEY (complaint_id) REFERENCES complaints(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS complaint_updates (
              id INTEGER PRIMARY KEY AUTOINCREMENT,
              complaint_id INTEGER NOT NULL,
              actor_id INTEGER,
              actor_role TEXT NOT NULL DEFAULT 'system',
              actor_name TEXT NOT NULL,
              status_from TEXT,
              status_to TEXT,
              message TEXT NOT NULL,
              is_public INTEGER NOT NULL DEFAULT 1,
              created_at TEXT NOT NULL DEFAULT (datetime('now')),
              FOREIGN KEY (complaint_id) REFERENCES complaints(id) ON DELETE CASCADE,
              FOREIGN KEY (actor_id) REFERENCES users(id) ON DELETE SET NULL
            );

            CREATE TABLE IF NOT EXISTS notifications (
              id INTEGER PRIMARY KEY AUTOINCREMENT,
              user_id INTEGER NOT NULL,
              complaint_id INTEGER,
              ticket_code TEXT,
              title TEXT NOT NULL,
              message TEXT NOT NULL,
              type TEXT NOT NULL DEFAULT 'status',
              is_read INTEGER NOT NULL DEFAULT 0,
              created_at TEXT NOT NULL DEFAULT (datetime('now')),
              FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
              FOREIGN KEY (complaint_id) REFERENCES complaints(id) ON DELETE CASCADE
            );

            CREATE INDEX IF NOT EXISTS idx_complaints_status ON complaints(status);
            CREATE INDEX IF NOT EXISTS idx_complaints_category ON complaints(category);
            CREATE INDEX IF NOT EXISTS idx_complaints_priority ON complaints(priority);
            CREATE INDEX IF NOT EXISTS idx_complaints_state_city ON complaints(state, city);
            CREATE INDEX IF NOT EXISTS idx_complaints_citizen ON complaints(citizen_id);
            CREATE INDEX IF NOT EXISTS idx_complaints_created ON complaints(created_at);
            CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, is_read);
            """
        )
        db.commit()
    finally:
        if owns_conn:
            db.close()


def generate_ticket_code(conn: sqlite3.Connection) -> str:
    """Generate sequential CivicSense ticket code like CS-2026-00065."""
    year = datetime.now().year
    row = conn.execute("SELECT MAX(id) AS max_id FROM complaints").fetchone()
    next_id = int((row["max_id"] if row and row["max_id"] is not None else 0)) + 1
    return f"CS-{year}-{next_id:05d}"
