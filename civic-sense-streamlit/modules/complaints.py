"""Complaint CRUD, safe image uploads, comments, upvotes, departments, and notifications."""

from __future__ import annotations

import json
import secrets
import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from modules.ai import analyze_complaint, detect_duplicates
from modules.config import (
    ALLOWED_IMAGE_EXTENSIONS,
    ALLOWED_IMAGE_MIME_TYPES,
    CATEGORIES,
    CATEGORY_TO_DEPT_CODE,
    MAX_UPLOAD_SIZE_BYTES,
    MAX_UPLOADS_PER_COMPLAINT,
    PRIORITIES,
    STATUSES,
    UPLOADS_DIR,
)
from modules.db import generate_ticket_code, get_connection


def _format_complaint(row: Any, images: list[dict[str, Any]] | None = None, include_pii: bool = False) -> dict[str, Any]:
    try:
        factors = json.loads(row["ai_priority_factors"]) if row["ai_priority_factors"] else []
    except Exception:
        factors = []
    img_list = images or []
    item: dict[str, Any] = {
        "id": row["id"],
        "ticketCode": row["ticket_code"],
        "citizenId": row["citizen_id"],
        "title": row["title"],
        "description": row["description"],
        "category": row["category"],
        "aiSuggestedCategory": row["ai_suggested_category"],
        "priority": row["priority"],
        "aiPriorityScore": row["ai_priority_score"],
        "aiPriorityFactors": factors,
        "aiSummary": row["ai_summary"],
        "aiProvider": row["ai_provider"],
        "aiModeLabel": "Gemini AI" if row["ai_provider"] == "gemini" else "Rule-Based Fallback",
        "status": row["status"],
        "state": row["state"],
        "city": row["city"],
        "locality": row["locality"],
        "address": row["address"],
        "pincode": row["pincode"],
        "latitude": row["latitude"],
        "longitude": row["longitude"],
        "departmentId": row["department_id"],
        "departmentName": row["department_name"],
        "departmentCode": row["department_code"],
        "assignedOfficer": row["assigned_officer"],
        "resolutionNote": row["resolution_note"],
        "duplicateOfId": row["duplicate_of_id"],
        "duplicateScore": row["duplicate_score"],
        "duplicateTicketCode": row["duplicate_ticket_code"],
        "upvotes": int(row["upvotes"] or 0),
        "images": img_list,
        "imageCount": len(img_list) if img_list else int(row["image_count"] or 0),
        "createdAt": row["created_at"],
        "updatedAt": row["updated_at"],
        "resolvedAt": row["resolved_at"],
    }
    if include_pii:
        item["citizen"] = {
            "id": row["citizen_id"],
            "fullName": row["citizen_name"],
            "email": row["citizen_email"],
            "phone": row["citizen_phone"],
        }
    return item


def get_departments() -> list[dict[str, Any]]:
    conn = get_connection()
    try:
        rows = conn.execute(
            "SELECT id, code, name, description, sla_hours, contact_email FROM departments ORDER BY name ASC"
        ).fetchall()
        return [
            {
                "id": r["id"],
                "code": r["code"],
                "name": r["name"],
                "description": r["description"],
                "slaHours": r["sla_hours"],
                "contactEmail": r["contact_email"],
            }
            for r in rows
        ]
    finally:
        conn.close()


def list_complaints(
    user: dict[str, Any],
    search: str = "",
    state: str = "All",
    city: str = "All",
    category: str = "All",
    status: str = "All",
    priority: str = "All",
    department_id: int | str = "All",
    sort: str = "newest",
    limit: int = 100,
) -> list[dict[str, Any]]:
    """List complaints with strict RBAC (citizens see only their own records)."""
    conn = get_connection()
    try:
        where: list[str] = []
        params: list[Any] = []
        is_admin = user.get("role") == "admin"

        if not is_admin:
            where.append("c.citizen_id = ?")
            params.append(int(user["id"]))

        q = (search or "").strip().lower()
        if q:
            like = f"%{q}%"
            where.append(
                "(LOWER(c.ticket_code) LIKE ? OR LOWER(c.title) LIKE ? OR LOWER(c.description) LIKE ? "
                "OR LOWER(c.city) LIKE ? OR LOWER(COALESCE(c.locality, '')) LIKE ?)"
            )
            params.extend([like, like, like, like, like])

        if state and state != "All":
            where.append("c.state = ?")
            params.append(state)
        if city and city != "All":
            where.append("c.city = ?")
            params.append(city)
        if category and category != "All":
            where.append("c.category = ?")
            params.append(category)
        if status and status != "All":
            where.append("c.status = ?")
            params.append(status)
        if priority and priority != "All":
            where.append("c.priority = ?")
            params.append(priority)
        if department_id and str(department_id) != "All":
            where.append("c.department_id = ?")
            params.append(int(department_id))

        where_sql = f"WHERE {' AND '.join(where)}" if where else ""
        order_by = {
            "oldest": "c.created_at ASC",
            "priority": "c.ai_priority_score DESC, c.created_at DESC",
            "updated": "c.updated_at DESC",
        }.get(sort, "c.created_at DESC")

        rows = conn.execute(
            f"""
            SELECT c.*, d.name AS department_name, d.code AS department_code,
                   u.full_name AS citizen_name, u.email AS citizen_email, u.phone AS citizen_phone,
                   dup.ticket_code AS duplicate_ticket_code,
                   (SELECT COUNT(*) FROM complaint_images ci WHERE ci.complaint_id = c.id) AS image_count
            FROM complaints c
            LEFT JOIN departments d ON d.id = c.department_id
            LEFT JOIN users u ON u.id = c.citizen_id
            LEFT JOIN complaints dup ON dup.id = c.duplicate_of_id
            {where_sql}
            ORDER BY {order_by}
            LIMIT ?
            """,
            [*params, min(200, max(1, int(limit)))],
        ).fetchall()

        return [_format_complaint(r, include_pii=is_admin) for r in rows]
    finally:
        conn.close()


def get_complaint_detail(user: dict[str, Any], complaint_id: int) -> tuple[dict[str, Any] | None, str | None]:
    """Fetch a single complaint with images, timeline updates, and nearby duplicate matches."""
    conn = get_connection()
    try:
        row = conn.execute(
            """
            SELECT c.*, d.name AS department_name, d.code AS department_code,
                   u.full_name AS citizen_name, u.email AS citizen_email, u.phone AS citizen_phone,
                   dup.ticket_code AS duplicate_ticket_code,
                   0 AS image_count
            FROM complaints c
            LEFT JOIN departments d ON d.id = c.department_id
            LEFT JOIN users u ON u.id = c.citizen_id
            LEFT JOIN complaints dup ON dup.id = c.duplicate_of_id
            WHERE c.id = ?
            """,
            (int(complaint_id),),
        ).fetchone()
        if not row:
            return None, "Complaint not found."
        is_admin = user.get("role") == "admin"
        if not is_admin and int(row["citizen_id"]) != int(user["id"]):
            return None, "You can only view your own complaints."

        img_rows = conn.execute(
            "SELECT id, file_name, original_name, mime_type, file_size, url FROM complaint_images WHERE complaint_id = ? ORDER BY id ASC",
            (int(complaint_id),),
        ).fetchall()
        images = [dict(r) for r in img_rows]

        upd_rows = conn.execute(
            """
            SELECT id, actor_role, actor_name, status_from, status_to, message, created_at
            FROM complaint_updates
            WHERE complaint_id = ?
            ORDER BY created_at ASC, id ASC
            """,
            (int(complaint_id),),
        ).fetchall()
        updates = [
            {
                "id": r["id"],
                "actorRole": r["actor_role"],
                "actorName": r["actor_name"],
                "statusFrom": r["status_from"],
                "statusTo": r["status_to"],
                "message": r["message"],
                "createdAt": r["created_at"],
            }
            for r in upd_rows
        ]

        dups = detect_duplicates(
            conn,
            {
                "title": row["title"],
                "description": row["description"],
                "category": row["category"],
                "city": row["city"],
                "state": row["state"],
                "locality": row["locality"],
                "latitude": row["latitude"],
                "longitude": row["longitude"],
            },
            exclude_id=int(row["id"]),
        )

        return (
            {
                "complaint": _format_complaint(row, images=images, include_pii=is_admin or int(row["citizen_id"]) == int(user["id"])),
                "updates": updates,
                "potentialDuplicates": dups["matches"],
            },
            None,
        )
    finally:
        conn.close()


def create_complaint(
    user: dict[str, Any],
    title: str,
    description: str,
    state: str,
    city: str,
    category: str = "",
    locality: str = "",
    address: str = "",
    pincode: str = "",
    latitude: float | None = None,
    longitude: float | None = None,
    uploaded_files: list[Any] | None = None,
    duplicate_of_id: int | None = None,
    duplicate_score: int | None = None,
) -> tuple[dict[str, Any] | None, str | None]:
    """Validate, AI-triage, persist a complaint with optional image proofs, and notify the citizen."""
    clean_title = (title or "").strip()
    clean_desc = (description or "").strip()
    if len(clean_title) < 5:
        return None, "Title must be at least 5 characters."
    if len(clean_desc) < 15:
        return None, "Description must be at least 15 characters."
    if not (state or "").strip() or not (city or "").strip():
        return None, "City and State are required."

    files = list(uploaded_files or [])[:MAX_UPLOADS_PER_COMPLAINT]
    for f in files:
        ext = Path(f.name).suffix.lower()
        if ext not in ALLOWED_IMAGE_EXTENSIONS:
            return None, f"{f.name} is not a supported image type (JPG, PNG, WebP, GIF)."
        mime = getattr(f, "type", "")
        if mime and mime not in ALLOWED_IMAGE_MIME_TYPES:
            return None, f"{f.name} has unsupported MIME type ({mime})."
        raw = f.getvalue()
        if len(raw) > MAX_UPLOAD_SIZE_BYTES:
            return None, f"{f.name} exceeds the 5 MB file limit."

    analysis = analyze_complaint(
        title=clean_title,
        description=clean_desc,
        category=category,
        city=city,
        state=state,
        locality=locality,
    )
    final_category = category if category in CATEGORIES else analysis["suggestedCategory"]

    conn = get_connection()
    try:
        dept_code = CATEGORY_TO_DEPT_CODE.get(final_category, "PWD")
        dept = conn.execute("SELECT id, name FROM departments WHERE code = ?", (dept_code,)).fetchone()

        dups = detect_duplicates(
            conn,
            {
                "title": clean_title,
                "description": clean_desc,
                "category": final_category,
                "city": city,
                "state": state,
                "locality": locality,
                "latitude": latitude,
                "longitude": longitude,
            },
        )
        link_id = None
        link_score = None
        if duplicate_of_id:
            ref = conn.execute("SELECT id FROM complaints WHERE id = ?", (int(duplicate_of_id),)).fetchone()
            if ref:
                link_id = int(ref["id"])
                link_score = int(duplicate_score or (dups["matches"][0]["similarity"] if dups["matches"] else 75))
        elif dups["matches"] and dups["matches"][0]["similarity"] >= 78:
            link_id = int(dups["matches"][0]["id"])
            link_score = int(dups["matches"][0]["similarity"])

        ticket_code = generate_ticket_code(conn)
        now_iso = datetime.now(timezone.utc).isoformat()

        cur = conn.execute(
            """
            INSERT INTO complaints (
              ticket_code, citizen_id, title, description, category, ai_suggested_category,
              priority, ai_priority_score, ai_priority_factors, ai_summary, ai_analysis_json, ai_provider,
              status, state, city, locality, address, pincode, latitude, longitude,
              department_id, duplicate_of_id, duplicate_score, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Submitted', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                ticket_code, int(user["id"]), clean_title, clean_desc, final_category,
                analysis["suggestedCategory"], analysis["priority"], analysis["priorityScore"],
                json.dumps(analysis["priorityFactors"]), analysis["summary"], json.dumps(analysis),
                analysis["aiMeta"]["provider"], state.strip(), city.strip(),
                (locality or "").strip() or None, (address or "").strip() or None,
                (pincode or "").strip() or None, latitude, longitude,
                int(dept["id"]) if dept else None, link_id, link_score, now_iso, now_iso,
            ),
        )
        cid = int(cur.lastrowid)

        for f in files:
            ext = Path(f.name).suffix.lower()
            safe_name = f"{int(time.time() * 1000)}-{secrets.token_hex(6)}{ext}"
            dest = UPLOADS_DIR / safe_name
            raw = f.getvalue()
            dest.write_bytes(raw)
            conn.execute(
                """
                INSERT INTO complaint_images (complaint_id, file_name, original_name, mime_type, file_size, url)
                VALUES (?, ?, ?, ?, ?, ?)
                """,
                (cid, safe_name, Path(f.name).name[:120], getattr(f, "type", "image/png"), len(raw), str(dest)),
            )

        dept_label = dept["name"] if dept else "Municipal Desk"
        conn.execute(
            """
            INSERT INTO complaint_updates (complaint_id, actor_id, actor_role, actor_name, status_from, status_to, message, is_public, created_at)
            VALUES (?, ?, ?, ?, NULL, 'Submitted', ?, 1, ?)
            """,
            (
                cid, int(user["id"]), user["role"], user["fullName"],
                f"Report submitted by citizen and triaged via {analysis['aiMeta']['modeLabel']} as {analysis['priority']} priority ({analysis['priorityScore']}/100). Auto-routed to {dept_label}.",
                now_iso,
            ),
        )
        conn.execute(
            """
            INSERT INTO notifications (user_id, complaint_id, ticket_code, title, message, type, is_read, created_at)
            VALUES (?, ?, ?, ?, ?, 'submitted', 0, ?)
            """,
            (
                int(user["id"]), cid, ticket_code,
                f"Complaint {ticket_code} received",
                f"Categorized under {final_category} ({analysis['priority']} priority) and queued for {dept_label}.",
                now_iso,
            ),
        )
        conn.commit()
        detail, err = get_complaint_detail(user, cid)
        if err:
            return None, err
        return {**detail, "aiAnalysis": analysis}, None
    except Exception:
        return None, "Unable to submit complaint right now. Please try again."
    finally:
        conn.close()


def update_complaint_admin(
    admin_user: dict[str, Any],
    complaint_id: int,
    status: str,
    priority: str,
    department_id: int | None,
    assigned_officer: str = "",
    comment: str = "",
) -> tuple[bool, str]:
    """Admin workflow update: status, priority, department, officer, timeline note & citizen notification."""
    if admin_user.get("role") != "admin":
        return False, "Only administrators can modify complaint workflow."
    if status not in STATUSES or priority not in PRIORITIES:
        return False, "Invalid status or priority value."

    conn = get_connection()
    try:
        existing = conn.execute("SELECT * FROM complaints WHERE id = ?", (int(complaint_id),)).fetchone()
        if not existing:
            return False, "Complaint not found."

        now_iso = datetime.now(timezone.utc).isoformat()
        resolved_at = (
            existing["resolved_at"] or now_iso
            if status == "Resolved"
            else existing["resolved_at"]
            if status == "Rejected"
            else None
        )
        clean_officer = (assigned_officer or "").strip() or None
        clean_comment = (comment or "").strip()
        res_note = clean_comment if status == "Resolved" and clean_comment else existing["resolution_note"]

        conn.execute(
            """
            UPDATE complaints
            SET status = ?, priority = ?, department_id = ?, assigned_officer = ?,
                resolution_note = ?, updated_at = ?, resolved_at = ?
            WHERE id = ?
            """,
            (status, priority, department_id, clean_officer, res_note, now_iso, resolved_at, int(complaint_id)),
        )

        changes: list[str] = []
        if status != existing["status"]:
            changes.append(f"Status changed to {status}")
        if priority != existing["priority"]:
            changes.append(f"Priority adjusted to {priority}")
        if department_id != existing["department_id"] and department_id is not None:
            dept = conn.execute("SELECT name FROM departments WHERE id = ?", (department_id,)).fetchone()
            if dept:
                changes.append(f"Assigned to {dept['name']}")
        if clean_officer and clean_officer != existing["assigned_officer"]:
            changes.append(f"Officer: {clean_officer}")

        msg = clean_comment or (". ".join(changes) + "." if changes else "Administrative review updated.")
        conn.execute(
            """
            INSERT INTO complaint_updates (complaint_id, actor_id, actor_role, actor_name, status_from, status_to, message, is_public, created_at)
            VALUES (?, ?, 'admin', ?, ?, ?, ?, 1, ?)
            """,
            (int(complaint_id), int(admin_user["id"]), admin_user["fullName"], existing["status"], status, msg, now_iso),
        )
        conn.execute(
            """
            INSERT INTO notifications (user_id, complaint_id, ticket_code, title, message, type, is_read, created_at)
            VALUES (?, ?, ?, ?, ?, ?, 0, ?)
            """,
            (
                int(existing["citizen_id"]), int(complaint_id), existing["ticket_code"],
                f"{existing['ticket_code']} updated to {status}" if status != existing["status"] else f"New update on {existing['ticket_code']}",
                msg[:180],
                "resolved" if status == "Resolved" else "status",
                now_iso,
            ),
        )
        conn.commit()
        return True, f"Updated {existing['ticket_code']} and notified citizen."
    except Exception:
        return False, "Failed to save complaint update."
    finally:
        conn.close()


def add_comment(user: dict[str, Any], complaint_id: int, message: str) -> tuple[bool, str]:
    clean = (message or "").strip()
    if len(clean) < 3 or len(clean) > 1000:
        return False, "Comment must be between 3 and 1000 characters."
    conn = get_connection()
    try:
        existing = conn.execute("SELECT * FROM complaints WHERE id = ?", (int(complaint_id),)).fetchone()
        if not existing:
            return False, "Complaint not found."
        if user.get("role") != "admin" and int(existing["citizen_id"]) != int(user["id"]):
            return False, "Not permitted to comment on this complaint."
        now_iso = datetime.now(timezone.utc).isoformat()
        conn.execute(
            """
            INSERT INTO complaint_updates (complaint_id, actor_id, actor_role, actor_name, status_from, status_to, message, is_public, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)
            """,
            (int(complaint_id), int(user["id"]), user["role"], user["fullName"], existing["status"], existing["status"], clean, now_iso),
        )
        conn.execute("UPDATE complaints SET updated_at = ? WHERE id = ?", (now_iso, int(complaint_id)))
        conn.commit()
        return True, "Follow-up update posted."
    except Exception:
        return False, "Could not post comment."
    finally:
        conn.close()


def upvote_complaint(complaint_id: int) -> int | None:
    conn = get_connection()
    try:
        conn.execute("UPDATE complaints SET upvotes = upvotes + 1 WHERE id = ?", (int(complaint_id),))
        conn.commit()
        row = conn.execute("SELECT upvotes FROM complaints WHERE id = ?", (int(complaint_id),)).fetchone()
        return int(row["upvotes"]) if row else None
    finally:
        conn.close()


def get_notifications(user_id: int) -> tuple[list[dict[str, Any]], int]:
    conn = get_connection()
    try:
        rows = conn.execute(
            """
            SELECT id, complaint_id, ticket_code, title, message, type, is_read, created_at
            FROM notifications
            WHERE user_id = ?
            ORDER BY created_at DESC, id DESC
            LIMIT 25
            """,
            (int(user_id),),
        ).fetchall()
        items = [
            {
                "id": r["id"],
                "complaintId": r["complaint_id"],
                "ticketCode": r["ticket_code"],
                "title": r["title"],
                "message": r["message"],
                "type": r["type"],
                "isRead": bool(r["is_read"]),
                "createdAt": r["created_at"],
            }
            for r in rows
        ]
        unread = sum(1 for n in items if not n["isRead"])
        return items, unread
    finally:
        conn.close()


def mark_all_notifications_read(user_id: int) -> None:
    conn = get_connection()
    try:
        conn.execute("UPDATE notifications SET is_read = 1 WHERE user_id = ?", (int(user_id),))
        conn.commit()
    finally:
        conn.close()
