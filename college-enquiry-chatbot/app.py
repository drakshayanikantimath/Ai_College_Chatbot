import os
from datetime import datetime
from functools import wraps
from flask import Flask, jsonify, redirect, render_template, request, session, url_for
from werkzeug.security import check_password_hash, generate_password_hash

from chatbot import get_chatbot_response
from database import get_connection, init_db

app = Flask(__name__)
app.secret_key = os.environ.get("FLASK_SECRET_KEY") or os.urandom(32).hex()

CATEGORIES = [
    "College Information",
    "Admissions",
    "Courses & Departments",
    "Facilities & Campus",
    "VTU Academics",
    "Examinations & Results",
]

init_db()


def load_config(conn):
    rows = conn.execute("SELECT key, value FROM college_config").fetchall()
    return {row["key"]: row["value"] for row in rows}


def admin_required(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        if not session.get("admin_logged_in"):
            return redirect(url_for("login"))
        return fn(*args, **kwargs)
    return wrapper


@app.route("/")
def index():
    conn = get_connection()
    config = load_config(conn)
    sample_faqs = conn.execute(
        "SELECT id, category, question FROM faqs ORDER BY id ASC LIMIT 8"
    ).fetchall()
    conn.close()
    return render_template("index.html", config=config, sample_faqs=sample_faqs)


@app.route("/ask", methods=["POST"])
def ask():
    data = request.get_json(silent=True) or {}
    question = (data.get("question") or "").strip()
    if not question:
        return jsonify({"error": "Question cannot be empty."}), 400

    conn = get_connection()
    config = load_config(conn)
    faq_rows = conn.execute(
        "SELECT id, category, question, keywords, answer FROM faqs"
    ).fetchall()
    conn.close()

    faqs = [dict(row) for row in faq_rows]
    result = get_chatbot_response(question, faqs, config)
    return jsonify(result)


@app.route("/login", methods=["GET", "POST"])
def login():
    conn = get_connection()
    config = load_config(conn)
    admin_row = conn.execute("SELECT * FROM admins LIMIT 1").fetchone()
    env_password = os.environ.get("ADMIN_PASSWORD", "").strip()
    requires_setup = admin_row is None and not env_password
    error = None

    if request.method == "POST":
        username = (request.form.get("username") or "admin").strip()
        password = request.form.get("password") or ""

        if requires_setup:
            if len(password) < 6:
                error = "Initial password must be at least 6 characters."
            else:
                pw_hash = generate_password_hash(password)
                conn.execute(
                    "INSERT INTO admins (username, password_hash, created_at) VALUES (?, ?, ?)",
                    (username, pw_hash, datetime.utcnow().isoformat()),
                )
                conn.commit()
                conn.close()
                session["admin_logged_in"] = True
                session["admin_user"] = username
                return redirect(url_for("admin_dashboard"))
        else:
            valid = False
            if env_password and password == env_password:
                valid = True
            elif admin_row and admin_row["username"] == username and check_password_hash(
                admin_row["password_hash"], password
            ):
                valid = True

            if valid:
                conn.close()
                session["admin_logged_in"] = True
                session["admin_user"] = username
                return redirect(url_for("admin_dashboard"))
            error = "Invalid username or password."

    conn.close()
    return render_template(
        "login.html",
        config=config,
        requires_setup=requires_setup,
        error=error,
    )


@app.route("/logout")
def logout():
    session.clear()
    return redirect(url_for("index"))


@app.route("/admin")
@admin_required
def admin_dashboard():
    conn = get_connection()
    config = load_config(conn)
    faqs = conn.execute(
        "SELECT id, category, question, keywords, answer, updated_at FROM faqs ORDER BY id DESC"
    ).fetchall()
    conn.close()
    return render_template(
        "admin.html",
        config=config,
        faqs=faqs,
        categories=CATEGORIES,
    )


@app.route("/admin/add", methods=["POST"])
@admin_required
def add_faq():
    category = request.form.get("category", "").strip()
    question = request.form.get("question", "").strip()
    keywords = request.form.get("keywords", "").strip()
    answer = request.form.get("answer", "").strip()

    if category in CATEGORIES and question and answer:
        conn = get_connection()
        conn.execute(
            "INSERT INTO faqs (category, question, keywords, answer, updated_at) VALUES (?, ?, ?, ?, ?)",
            (category, question, keywords, answer, datetime.utcnow().isoformat()),
        )
        conn.commit()
        conn.close()

    return redirect(url_for("admin_dashboard"))


@app.route("/admin/edit/<int:faq_id>", methods=["POST"])
@admin_required
def edit_faq(faq_id):
    category = request.form.get("category", "").strip()
    question = request.form.get("question", "").strip()
    keywords = request.form.get("keywords", "").strip()
    answer = request.form.get("answer", "").strip()

    if category in CATEGORIES and question and answer:
        conn = get_connection()
        conn.execute(
            "UPDATE faqs SET category = ?, question = ?, keywords = ?, answer = ?, updated_at = ? WHERE id = ?",
            (category, question, keywords, answer, datetime.utcnow().isoformat(), faq_id),
        )
        conn.commit()
        conn.close()

    return redirect(url_for("admin_dashboard"))


@app.route("/admin/delete/<int:faq_id>", methods=["POST"])
@admin_required
def delete_faq(faq_id):
    conn = get_connection()
    conn.execute("DELETE FROM faqs WHERE id = ?", (faq_id,))
    conn.commit()
    conn.close()
    return redirect(url_for("admin_dashboard"))


@app.route("/admin/config", methods=["POST"])
@admin_required
def update_config():
    allowed_keys = [
        "college_name",
        "short_name",
        "location",
        "college_code",
        "timings",
        "contact_phone",
        "contact_email",
        "website_url",
        "vtu_scheme",
        "vtu_circular_note",
        "similarity_threshold",
    ]
    conn = get_connection()
    for key in allowed_keys:
        val = request.form.get(key)
        if val is not None and val.strip():
            conn.execute(
                "INSERT OR REPLACE INTO college_config (key, value) VALUES (?, ?)",
                (key, val.strip()),
            )
    conn.commit()
    conn.close()
    return redirect(url_for("admin_dashboard"))


if __name__ == "__main__":
    app.run(debug=True, port=5000)
