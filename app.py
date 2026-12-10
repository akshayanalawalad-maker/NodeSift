from flask import Flask, jsonify, request, send_from_directory
from contextlib import contextmanager
import sqlite3
from pathlib import Path
from datetime import datetime, timezone, timedelta
import secrets
import os
import re
import smtplib
import urllib.parse
import urllib.request
import base64
from email.message import EmailMessage
from werkzeug.security import generate_password_hash, check_password_hash


BASE_DIR = Path(__file__).resolve().parent
DB_PATH = BASE_DIR / "netsentinel.db"


def load_local_env():
    """Load simple KEY=VALUE settings from a local .env file, if present."""
    env_file = BASE_DIR / ".env"
    if not env_file.exists():
        return
    for raw_line in env_file.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        key = key.strip()
        value = value.strip().strip('"').strip("'")
        if key:
            os.environ.setdefault(key, value)


load_local_env()

 
app = Flask(__name__)

# Session security configuration
SECRET_FILE = BASE_DIR / ".flask_secret"

if SECRET_FILE.exists():
    SECRET_KEY = SECRET_FILE.read_text().strip()
else:
    SECRET_KEY = secrets.token_hex(32)
    SECRET_FILE.write_text(SECRET_KEY)

app.secret_key = SECRET_KEY

app.config["SESSION_COOKIE_HTTPONLY"] = True
app.config["SESSION_COOKIE_SAMESITE"] = "Lax"
app.config["SESSION_COOKIE_SECURE"] = False  # Local development only
app.config["PERMANENT_SESSION_LIFETIME"] = 60 * 60 * 8


# ---------- DATABASE ----------

@contextmanager
def get_db():
    connection = sqlite3.connect(DB_PATH)
    connection.row_factory = sqlite3.Row
    try:
        yield connection
        connection.commit()
    except Exception:
        connection.rollback()
        raise
    finally:
        connection.close()


def init_db():
    with get_db() as db:
        db.execute("""
            CREATE TABLE IF NOT EXISTS packets (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                protocol TEXT NOT NULL,
                source TEXT NOT NULL,
                destination TEXT NOT NULL,
                size INTEGER NOT NULL DEFAULT 0,
                recorded_at TEXT NOT NULL
            )
        """)

      
        packet_columns = {
            row["name"] for row in db.execute("PRAGMA table_info(packets)")
        }
        if "size" not in packet_columns:
            db.execute(
                "ALTER TABLE packets ADD COLUMN size INTEGER NOT NULL DEFAULT 0"
            )

        db.execute("""
            CREATE TABLE IF NOT EXISTS incidents (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                title TEXT NOT NULL,
                source TEXT NOT NULL,
                protocol TEXT NOT NULL,
                severity TEXT NOT NULL,
                category TEXT NOT NULL,
                status TEXT NOT NULL DEFAULT 'Active',
                created_at TEXT NOT NULL
            )
        """)

                # User accounts
        db.execute("""
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                username TEXT UNIQUE NOT NULL,
                password_hash TEXT NOT NULL,
                created_at TEXT NOT NULL
            )
        """)
        # Database migration for profile and registration
        user_columns = {
            row["name"] for row in db.execute("PRAGMA table_info(users)")
        }

        new_columns = {
            "display_name": "TEXT DEFAULT ''",
            "avatar": "TEXT DEFAULT '👤'",
            "email": "TEXT",
            "phone": "TEXT",
            "email_verified": "INTEGER DEFAULT 0",
            "phone_verified": "INTEGER DEFAULT 0",
            "is_active": "INTEGER DEFAULT 1",
            "email_otp_hash": "TEXT",
            "phone_otp_hash": "TEXT",
            "email_otp_expires_at": "TEXT",
            "phone_otp_expires_at": "TEXT",
            "email_otp_attempts": "INTEGER DEFAULT 0",
            "phone_otp_attempts": "INTEGER DEFAULT 0",
            "email_otp_sent_at": "TEXT",
            "phone_otp_sent_at": "TEXT"
        }

        for column, definition in new_columns.items():
            if column not in user_columns:
                db.execute(
                    f"ALTER TABLE users ADD COLUMN {column} {definition}"
                )

        # Ensure email and phone numbers are unique when provided
        db.execute("""
            CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email
            ON users(email)
        """)

        db.execute("""
            CREATE UNIQUE INDEX IF NOT EXISTS idx_users_phone
            ON users(phone)
        """)

        # Create the first demo account only if no users exist
        user_count = db.execute(
            "SELECT COUNT(*) FROM users"
        ).fetchone()[0]

        if user_count == 0:
            db.execute("""
                INSERT INTO users (username, password_hash, created_at)
                VALUES (?, ?, ?)
            """, (
                "admin",
                generate_password_hash("NodeSift@123"),
                now_utc()
            ))


def now_utc():
    return datetime.now(timezone.utc).isoformat()



# ---------- AUTHENTICATION ----------

from flask import session


@app.route("/api/auth/login", methods=["POST"])
def login():
    data = request.get_json(silent=True) or {}

    identifier = str(data.get("identifier", data.get("username", ""))).strip()
    password = str(data.get("password", ""))

    if not identifier or not password:
        return jsonify({"error": "Enter your email/phone/username and password."}), 400

    with get_db() as db:
        user = db.execute(
            """SELECT * FROM users
               WHERE (username = ? OR lower(email) = lower(?) OR phone = ?)
                 AND COALESCE(is_active, 1) = 1""",
            (identifier, identifier, identifier)
        ).fetchone()

    if not user or not check_password_hash(user["password_hash"], password):
        return jsonify({"error": "Invalid login details, or the account is not verified."}), 401

    session.clear()
    session["user_id"] = user["id"]
    session["username"] = user["username"]
    session.permanent = False

    return jsonify({"message": "Login successful", "username": user["username"]})


# ---------- EMAIL + PHONE OTP REGISTRATION ----------
OTP_LIFETIME_SECONDS = 600
OTP_RESEND_COOLDOWN_SECONDS = 60
OTP_MAX_ATTEMPTS = 5


def _make_otp():
    return f"{secrets.randbelow(900000) + 100000:06d}"


def _otp_expiry():
    return (datetime.now(timezone.utc) + timedelta(seconds=OTP_LIFETIME_SECONDS)).isoformat()


def _send_email_otp(destination, code):
    smtp_host = os.getenv("NODESIFT_SMTP_HOST", "smtp.gmail.com")
    smtp_port = int(os.getenv("NODESIFT_SMTP_PORT", "587"))
    sender = os.getenv("NODESIFT_SMTP_USER", "").strip()
    app_password = os.getenv("NODESIFT_SMTP_PASSWORD", "").strip()
    if smtp_host.lower() == "smtp.gmail.com":
        app_password = "".join(app_password.split())
    if not sender or not app_password:
        raise RuntimeError("Email provider is not configured.")

    message = EmailMessage()
    message["Subject"] = "Your NodeSift verification code"
    message["From"] = sender
    message["To"] = destination
    message.set_content(
        f"Your NodeSift verification code is {code}. It expires in 10 minutes. "
        "If you did not request this, you can ignore this email."
    )
    with smtplib.SMTP(smtp_host, smtp_port, timeout=20) as smtp:
        smtp.ehlo()
        smtp.starttls()
        smtp.ehlo()
        smtp.login(sender, app_password)
        smtp.send_message(message)


def _send_sms_otp(destination, code):
    account_sid = os.getenv("NODESIFT_TWILIO_ACCOUNT_SID", "").strip()
    auth_token = os.getenv("NODESIFT_TWILIO_AUTH_TOKEN", "").strip()
    from_number = os.getenv("NODESIFT_TWILIO_FROM_NUMBER", "").strip()
    if not account_sid or not auth_token or not from_number:
        raise RuntimeError("SMS provider is not configured.")

    endpoint = (
        f"https://api.twilio.com/2010-04-01/Accounts/"
        f"{account_sid}/Messages.json"
    )
    body = urllib.parse.urlencode({
        "To": destination,
        "From": from_number,
        "Body": f"Your NodeSift verification code is {code}. It expires in 10 minutes."
    }).encode("utf-8")
    token = base64.b64encode(f"{account_sid}:{auth_token}".encode("utf-8")).decode("ascii")
    req = urllib.request.Request(
        endpoint, data=body,
        headers={"Authorization": f"Basic {token}",
                 "Content-Type": "application/x-www-form-urlencoded"},
        method="POST"
    )
    with urllib.request.urlopen(req, timeout=20) as response:
        if response.status not in (200, 201):
            raise RuntimeError("SMS provider rejected the request.")


def _otp_is_expired(value):
    try:
        expiry = datetime.fromisoformat(value)
        if expiry.tzinfo is None:
            expiry = expiry.replace(tzinfo=timezone.utc)
        return datetime.now(timezone.utc) > expiry
    except (TypeError, ValueError):
        return True





@app.route("/api/auth/register", methods=["POST"])
def register_account():
    data = request.get_json(silent=True) or {}
    full_name = str(data.get("full_name", "")).strip()
    email = str(data.get("email", "")).strip().lower()
    phone = str(data.get("phone", "")).strip()
    password = str(data.get("password", ""))

    if not full_name or len(full_name) > 60:
        return jsonify({"error": "Enter a name between 1 and 60 characters."}), 400
    if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", email):
        return jsonify({"error": "Enter a valid email address."}), 400
    if not re.fullmatch(r"\+[1-9]\d{7,14}", phone):
        return jsonify({"error": "Enter phone number in international format, e.g. +919876543210."}), 400
    if len(password) < 8:
        return jsonify({"error": "Password must contain at least 8 characters."}), 400
    if not os.getenv("NODESIFT_SMTP_USER") or not os.getenv("NODESIFT_SMTP_PASSWORD"):
        return jsonify({"error": "Email delivery is not configured on the server yet."}), 503

    code = _make_otp()
    username_base = re.sub(r"[^a-zA-Z0-9_]", "", email.split("@")[0])[:24] or "user"
    with get_db() as db:
        # Remove an abandoned, expired, unverified registration for these details.
        old = db.execute(
            "SELECT id, email_otp_expires_at FROM users WHERE lower(email) = ? OR phone = ?",
            (email, phone)
        ).fetchall()
        for row in old:
            if row["email_otp_expires_at"] and _otp_is_expired(row["email_otp_expires_at"]):
                db.execute("DELETE FROM users WHERE id = ? AND COALESCE(is_active, 1) = 0", (row["id"],))
        existing = db.execute(
            "SELECT id FROM users WHERE lower(email) = ? OR phone = ?",
            (email, phone)
        ).fetchone()
        if existing:
            return jsonify({"error": "An account with that email or phone already exists."}), 409

        username = username_base
        suffix = 1
        while db.execute("SELECT id FROM users WHERE username = ?", (username,)).fetchone():
            username = f"{username_base}{suffix}"
            suffix += 1
        cursor = db.execute(
            """INSERT INTO users
               (username, password_hash, created_at, display_name, email, phone,
                email_verified, phone_verified, is_active, email_otp_hash,
                email_otp_expires_at, email_otp_attempts, email_otp_sent_at)
               VALUES (?, ?, ?, ?, ?, ?, 0, 0, 0, ?, ?, 0, ?)""",
            (username, generate_password_hash(password), now_utc(), full_name,
             email, phone, generate_password_hash(code), _otp_expiry(), now_utc())
        )
        user_id = cursor.lastrowid

    try:
        _send_email_otp(email, code)
    except Exception as error:
        with get_db() as db:
            db.execute("DELETE FROM users WHERE id = ? AND COALESCE(is_active, 1) = 0", (user_id,))
        app.logger.exception("NodeSift email OTP delivery failed")
        if isinstance(error, smtplib.SMTPAuthenticationError):
            if os.getenv("NODESIFT_SMTP_HOST", "smtp.gmail.com").strip().lower() == "smtp.gmail.com":
                message = (
                    "Gmail rejected the SMTP login. Use a Google App Password "
                    "(with 2-Step Verification enabled), not your regular account password."
                )
            else:
                message = "The SMTP provider rejected the login. Check the SMTP username and password."
        else:
            message = "We couldn't send the email code. Check the SMTP settings and try again."
        return jsonify({"error": message}), 502

    session.clear()
    session["pending_registration_id"] = user_id
    return jsonify({"message": "Email verification code sent.", "next_step": "verify_email"}), 201


@app.route("/api/auth/verify-email", methods=["POST"])
def verify_registration_email():
    user_id = session.get("pending_registration_id")
    code = str((request.get_json(silent=True) or {}).get("code", "")).strip()
    if not user_id or not re.fullmatch(r"\d{6}", code):
        return jsonify({"error": "Enter the six-digit email code."}), 400

    with get_db() as db:
        user = db.execute("SELECT * FROM users WHERE id = ? AND COALESCE(is_active, 1) = 0", (user_id,)).fetchone()
        if not user:
            session.pop("pending_registration_id", None)
            return jsonify({"error": "Registration session expired. Please create your account again."}), 400
        if user["email_verified"]:
            email_ok = True
        else:
            attempts = user["email_otp_attempts"] or 0
            if attempts >= OTP_MAX_ATTEMPTS:
                return jsonify({"error": "Too many incorrect attempts. Start registration again."}), 429
            if _otp_is_expired(user["email_otp_expires_at"]):
                return jsonify({"error": "Email code expired. Please start registration again."}), 400
            if not check_password_hash(user["email_otp_hash"] or "", code):
                db.execute("UPDATE users SET email_otp_attempts = email_otp_attempts + 1 WHERE id = ?", (user_id,))
                return jsonify({"error": "Incorrect email verification code."}), 400
            db.execute("UPDATE users SET email_verified = 1, email_otp_hash = NULL, email_otp_expires_at = NULL WHERE id = ?", (user_id,))
            email_ok = True

    if email_ok:
        ok, message = _phone_otp_for_pending_user(user_id)
        if not ok:
            return jsonify({"error": message, "email_verified": True, "next_step": "send_phone_otp"}), 503
        return jsonify({
                "message": message,
                "next_step": "verify_phone",
                "phone_verification_mode": "demo"
})


@app.route("/api/auth/resend-phone-otp", methods=["POST"])
def resend_registration_phone_otp():
    user_id = session.get("pending_registration_id")
    if not user_id:
        return jsonify({"error": "Registration session expired. Please create your account again."}), 400
    ok, message = _phone_otp_for_pending_user(user_id)
    if not ok:
        return jsonify({"error": message}), 429 if "wait" in message.lower() else 503
    return jsonify({"message": message})


@app.route("/api/auth/verify-phone", methods=["POST"])
def verify_registration_phone():
    user_id = session.get("pending_registration_id")
    code = str((request.get_json(silent=True) or {}).get("code", "")).strip()
    if not user_id or not re.fullmatch(r"\d{6}", code):
        return jsonify({"error": "Enter the six-digit SMS code."}), 400

    with get_db() as db:
        user = db.execute("SELECT * FROM users WHERE id = ? AND COALESCE(is_active, 1) = 0", (user_id,)).fetchone()
        if not user or not user["email_verified"]:
            return jsonify({"error": "Complete email verification first."}), 400
        attempts = user["phone_otp_attempts"] or 0
        if attempts >= OTP_MAX_ATTEMPTS:
            return jsonify({"error": "Too many incorrect attempts. Request a new SMS code."}), 429
        if _otp_is_expired(user["phone_otp_expires_at"]):
            return jsonify({"error": "SMS code expired. Request a new code."}), 400
        if not check_password_hash(user["phone_otp_hash"] or "", code):
            db.execute("UPDATE users SET phone_otp_attempts = phone_otp_attempts + 1 WHERE id = ?", (user_id,))
            return jsonify({"error": "Incorrect SMS verification code."}), 400
        db.execute(
            """UPDATE users SET phone_verified = 1, is_active = 1,
               phone_otp_hash = NULL, phone_otp_expires_at = NULL WHERE id = ?""",
            (user_id,)
        )
        username = user["username"]

    session.clear()
    session["user_id"] = user_id
    session["username"] = username
    session.permanent = False
    return jsonify({"message": "Account verified successfully. Welcome to NodeSift!"})


@app.route("/api/auth/status", methods=["GET"])
def auth_status():
    if "user_id" not in session:
        return jsonify({
            "authenticated": False
        })

    with get_db() as db:
        user = db.execute(
            "SELECT username, display_name, avatar FROM users WHERE id = ? AND COALESCE(is_active, 1) = 1",
            (session["user_id"],)
        ).fetchone()

    if not user:
        session.clear()
        return jsonify({"authenticated": False})

    return jsonify({
        "authenticated": True,
        "username": user["username"],
        "display_name": user["display_name"] or user["username"],
        "avatar": user["avatar"] or "👤"
    })


@app.route("/api/auth/logout", methods=["POST"])
def logout():
    session.clear()

    return jsonify({
        "message": "Logged out successfully"
    })

@app.route("/api/auth/profile", methods=["POST"])
def update_profile():
    if "user_id" not in session:
        return jsonify({"error": "Authentication required"}), 401

    data = request.get_json(silent=True) or {}

    display_name = str(data.get("display_name", "")).strip()
    avatar = str(data.get("avatar", "👤"))

    allowed_avatars = {"👤", "🛡️", "⚡", "🛰️", "🔵", "🟣"}

    if not display_name:
        return jsonify({"error": "Display name cannot be empty."}), 400

    if len(display_name) > 30:
        return jsonify({"error": "Display name must be 30 characters or fewer."}), 400

    if avatar not in allowed_avatars:
        return jsonify({"error": "Please choose a valid avatar."}), 400

    with get_db() as db:
        db.execute(
            """
            UPDATE users
            SET display_name = ?, avatar = ?
            WHERE id = ?
            """,
            (display_name, avatar, session["user_id"])
        )

    return jsonify({
        "message": "Profile updated successfully.",
        "display_name": display_name,
        "avatar": avatar
    })

@app.route("/api/auth/change-password", methods=["POST"])
def change_password():
    if "user_id" not in session:
        return jsonify({"error": "Authentication required"}), 401

    data = request.get_json(silent=True) or {}

    current_password = str(data.get("current_password", ""))
    new_password = str(data.get("new_password", ""))

    if not current_password or not new_password:
        return jsonify({"error": "Complete all password fields."}), 400

    if len(new_password) < 8:
        return jsonify({
            "error": "New password must contain at least 8 characters."
        }), 400

    with get_db() as db:
        user = db.execute(
            "SELECT * FROM users WHERE id = ?",
            (session["user_id"],)
        ).fetchone()

        if not user or not check_password_hash(
            user["password_hash"], current_password
        ):
            return jsonify({"error": "Current password is incorrect."}), 400

        db.execute(
            "UPDATE users SET password_hash = ? WHERE id = ?",
            (generate_password_hash(new_password), session["user_id"])
        )

    return jsonify({"message": "Password changed successfully."})

# ---------- API ACCESS PROTECTION ----------

@app.before_request
def protect_api_routes():

    # Authentication routes remain accessible
    allowed_routes = {
        "/api/auth/login",
        "/api/auth/status",
        "/api/auth/logout",
        "/api/auth/register",
        "/api/auth/verify-email",
        "/api/auth/verify-phone",
        "/api/auth/resend-phone-otp"
    }

    # Protect all other API endpoints
    if request.path.startswith("/api/"):
        if request.path not in allowed_routes:
            if "user_id" not in session:
                return jsonify({
                    "error": "Authentication required"
                }), 401
            
            
# ---------- FRONTEND ----------

@app.route("/")
def home():
    return send_from_directory(BASE_DIR, "index.html")


@app.route("/style.css")
def styles():
    return send_from_directory(BASE_DIR, "style.css")


@app.route("/script.js")
def scripts():
    return send_from_directory(BASE_DIR, "script.js")


@app.route("/app.js")
def app_bundle():
    return send_from_directory(BASE_DIR, "app.js")


@app.route("/assets/<path:filename>")
def assets(filename):
    return send_from_directory(BASE_DIR / "assets", filename)


@app.route("/modules/<path:filename>")
def modules(filename):
    return send_from_directory(BASE_DIR / "modules", filename)


# ---------- PACKET API ----------

@app.route("/api/packets", methods=["GET"])
def get_packets():
    with get_db() as db:
        rows = db.execute(
            "SELECT * FROM packets ORDER BY id DESC"
        ).fetchall()

    return jsonify([dict(row) for row in rows])


@app.route("/api/packets", methods=["POST"])
def add_packet():
    data = request.get_json(silent=True) or {}

    protocol = str(data.get("protocol", "")).strip().upper()
    source = str(data.get("source", "")).strip()
    destination = str(data.get("destination", "")).strip()
    try:
        size = int(data.get("size") or 0)
    except (TypeError, ValueError):
        return jsonify({"error": "size must be a non-negative integer"}), 400

    if not all([protocol, source, destination]):
        return jsonify({
            "error": "protocol, source and destination are required"
        }), 400
    if size < 0:
        return jsonify({"error": "size must be a non-negative integer"}), 400

    recorded_at = now_utc()

    with get_db() as db:
        cursor = db.execute("""
            INSERT INTO packets
            (protocol, source, destination, size, recorded_at)
            VALUES (?, ?, ?, ?, ?)
        """, (protocol, source, destination, size, recorded_at))

        packet_id = cursor.lastrowid

    return jsonify({
        "id": packet_id,
        "protocol": protocol,
        "source": source,
        "destination": destination,
        "size": size,
        "recorded_at": recorded_at
    }), 201


# ---------- THREAT / INCIDENT API ----------

@app.route("/api/incidents", methods=["GET"])
def get_incidents():
    with get_db() as db:
        rows = db.execute(
            "SELECT * FROM incidents ORDER BY id DESC"
        ).fetchall()

    return jsonify([dict(row) for row in rows])


@app.route("/api/incidents", methods=["POST"])
def add_incident():
    data = request.get_json(silent=True) or {}

    title = str(data.get("title", "")).strip()
    source = str(data.get("source", "Unknown")).strip()
    protocol = str(data.get("protocol", "Unknown")).strip().upper()
    severity = str(data.get("severity", "Medium")).strip().title()
    category = str(data.get("category", "Traffic Anomaly")).strip()

    if not title:
        return jsonify({"error": "title is required"}), 400

    if severity not in {"Critical", "High", "Medium", "Low"}:
        return jsonify({"error": "Invalid severity"}), 400

    created_at = now_utc()

    with get_db() as db:
        cursor = db.execute("""
            INSERT INTO incidents
            (title, source, protocol, severity, category, status, created_at)
            VALUES (?, ?, ?, ?, ?, 'Active', ?)
        """, (title, source, protocol, severity, category, created_at))

        incident_id = cursor.lastrowid

    return jsonify({
        "id": incident_id,
        "title": title,
        "source": source,
        "protocol": protocol,
        "severity": severity,
        "category": category,
        "status": "Active",
        "created_at": created_at
    }), 201


@app.route("/api/incidents/<int:incident_id>/resolve", methods=["PATCH"])
def resolve_incident(incident_id):
    with get_db() as db:
        cursor = db.execute("""
            UPDATE incidents
            SET status = 'Resolved'
            WHERE id = ?
        """, (incident_id,))

    if cursor.rowcount == 0:
        return jsonify({"error": "Incident not found"}), 404

    return jsonify({
        "message": "Incident resolved",
        "id": incident_id,
        "status": "Resolved"
    })


# ---------- SUMMARY API ----------

@app.route("/api/summary", methods=["GET"])
def get_summary():
    with get_db() as db:
        packet_count = db.execute(
            "SELECT COUNT(*) FROM packets"
        ).fetchone()[0]
        host_count = db.execute("""
            SELECT COUNT(DISTINCT source)
            FROM packets
            WHERE source IS NOT NULL AND TRIM(source) != ''
        """).fetchone()[0]

        active_count = db.execute("""
            SELECT COUNT(*) FROM incidents WHERE status = 'Active'
        """).fetchone()[0]

        resolved_count = db.execute("""
            SELECT COUNT(*) FROM incidents WHERE status = 'Resolved'
        """).fetchone()[0]

        protocol_rows = db.execute("""
            SELECT protocol, COUNT(*) AS count
            FROM packets GROUP BY protocol
        """).fetchall()

    return jsonify({
        "total_packets": packet_count,
        "unique_hosts": host_count,
        "active_incidents": active_count,
        "resolved_incidents": resolved_count,
        "protocols": {
            row["protocol"]: row["count"] for row in protocol_rows
        }
    })


# ---------- START SERVER ----------

init_db()

if __name__ == "__main__":
    app.run(debug=True)
