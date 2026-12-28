"""Authentication, salted scrypt password hashing (Node.js compatible), and user registration."""

from __future__ import annotations

import hashlib
import hmac
import re
import secrets
from typing import Any

from modules.db import get_connection

EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def hash_password(password: str) -> str:
    """Hash password with salted scrypt matching Node.js default parameters (N=16384, r=8, p=1)."""
    salt = secrets.token_hex(16)
    derived = hashlib.scrypt(
        password.encode("utf-8"),
        salt=salt.encode("utf-8"),
        n=16384,
        r=8,
        p=1,
        dklen=64,
    )
    return f"scrypt:{salt}:{derived.hex()}"


def verify_password(password: str, stored_hash: str) -> bool:
    """Verify plaintext password against stored scrypt hash using constant-time comparison."""
    if not stored_hash or not stored_hash.startswith("scrypt:"):
        return False
    parts = stored_hash.split(":")
    if len(parts) != 3:
        return False
    _, salt, original_hex = parts
    try:
        derived = hashlib.scrypt(
            password.encode("utf-8"),
            salt=salt.encode("utf-8"),
            n=16384,
            r=8,
            p=1,
            dklen=64,
        )
        original = bytes.fromhex(original_hex)
    except ValueError:
        return False
    return len(derived) == len(original) and hmac.compare_digest(derived, original)


def sanitize_user(row: Any) -> dict[str, Any] | None:
    """Convert SQLite user row to safe session dictionary (never exposes password hash)."""
    if not row:
        return None
    return {
        "id": row["id"],
        "fullName": row["full_name"],
        "email": row["email"],
        "role": row["role"],
        "phone": row["phone"],
        "city": row["city"],
        "state": row["state"],
        "departmentId": row["department_id"],
        "createdAt": row["created_at"],
    }


def login_user(email: str, password: str) -> tuple[dict[str, Any] | None, str | None]:
    """Authenticate an existing user by email and password."""
    clean_email = (email or "").strip().lower()
    if not clean_email or not EMAIL_RE.match(clean_email):
        return None, "Please enter a valid email address."
    if not password:
        return None, "Password is required."

    conn = get_connection()
    try:
        row = conn.execute(
            "SELECT * FROM users WHERE LOWER(email) = ?", (clean_email,)
        ).fetchone()
        if not row or not verify_password(password, row["password_hash"]):
            return None, "Invalid email or password."
        return sanitize_user(row), None
    except Exception:
        return None, "Authentication service is temporarily unavailable."
    finally:
        conn.close()


def register_citizen(
    full_name: str,
    email: str,
    password: str,
    phone: str = "",
    city: str = "",
    state: str = "",
) -> tuple[dict[str, Any] | None, str | None]:
    """Register a new citizen account and create a welcome notification."""
    name = (full_name or "").strip()
    clean_email = (email or "").strip().lower()
    if len(name) < 2 or len(name) > 80:
        return None, "Full name must be between 2 and 80 characters."
    if not EMAIL_RE.match(clean_email):
        return None, "Please enter a valid email address."
    if len(password or "") < 6:
        return None, "Password must be at least 6 characters."

    conn = get_connection()
    try:
        existing = conn.execute(
            "SELECT id FROM users WHERE LOWER(email) = ?", (clean_email,)
        ).fetchone()
        if existing:
            return None, "An account with this email already exists."

        pw_hash = hash_password(password)
        cur = conn.execute(
            """
            INSERT INTO users (full_name, email, password_hash, role, phone, city, state)
            VALUES (?, ?, ?, 'citizen', ?, ?, ?)
            """,
            (
                name,
                clean_email,
                pw_hash,
                (phone or "").strip() or None,
                (city or "").strip() or None,
                (state or "").strip() or None,
            ),
        )
        user_id = int(cur.lastrowid)
        conn.execute(
            """
            INSERT INTO notifications (user_id, title, message, type, is_read)
            VALUES (?, ?, ?, 'system', 0)
            """,
            (
                user_id,
                "Welcome to CivicSense AI",
                "Your citizen account is active. You can now report infrastructure issues and track department progress in real time.",
            ),
        )
        conn.commit()
        row = conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
        return sanitize_user(row), None
    except Exception:
        return None, "Unable to create account right now. Please try again."
    finally:
        conn.close()
