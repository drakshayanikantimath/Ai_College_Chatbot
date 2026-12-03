import os
from functools import wraps
from flask import Flask, jsonify, redirect, render_template, request, session, url_for
from werkzeug.security import check_password_hash, generate_password_hash

from chatbot import find_best_answer
from database import get_connection, init_db, now_iso

app = Flask(__name__)
app.secret_key = os.environ.get("FLASK_SECRET_KEY", "dev-secret-change-in-production")

init_db()


def log_update(conn, college_id, username, role, table_name, action, summary):
    conn.execute(
        "INSERT INTO College_Update_History (college_id, admin_username, admin_role, table_name, action, summary, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
        (college_id, username, role, table_name, action, summary, now_iso()),
    )


def super_admin_required(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        if session.get("admin_role") != "super_admin":
            return redirect(url_for("admin_login"))
        return fn(*args, **kwargs)
    return wrapper


def college_admin_required(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        if session.get("admin_role") not in ("super_admin", "college_admin"):
            return redirect(url_for("admin_login"))
        return fn(*args, **kwargs)
    return wrapper


def student_required(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        if not session.get("student_id"):
            return redirect(url_for("student_login"))
        return fn(*args, **kwargs)
    return wrapper


@app.route("/")
def home():
    conn = get_connection()
    colleges_count = conn.execute("SELECT COUNT(*) FROM Colleges").fetchone()[0]
    districts = [r[0] for r in conn.execute("SELECT DISTINCT district FROM Colleges ORDER BY district").fetchall()]
    conn.close()
    return render_template("index.html", colleges_count=colleges_count, districts=districts)


@app.route("/colleges")
def college_directory():
    search = request.args.get("search", "").strip()
    district = request.args.get("district", "All").strip()
    category = request.args.get("category", "All").strip()

    conn = get_connection()
    query = "SELECT * FROM Colleges WHERE 1=1"
    params = []
    if district and district != "All":
        query += " AND district = ?"
        params.append(district)
    if category and category != "All":
        query += " AND category = ?"
        params.append(category)
    if search:
        query += " AND (LOWER(name) LIKE ? OR LOWER(location) LIKE ? OR LOWER(district) LIKE ?)"
        like = f"%{search.lower()}%"
        params.extend([like, like, like])
    query += " ORDER BY name ASC"

    colleges = conn.execute(query, params).fetchall()
    districts = [r[0] for r in conn.execute("SELECT DISTINCT district FROM Colleges ORDER BY district").fetchall()]
    categories = [r[0] for r in conn.execute("SELECT DISTINCT category FROM Colleges ORDER BY category").fetchall()]
    conn.close()
    return render_template(
        "colleges.html",
        colleges=colleges,
        districts=districts,
        categories=categories,
        search=search,
        selected_district=district,
        selected_category=category,
    )


@app.route("/colleges/<int:college_id>")
def college_detail(college_id: int):
    conn = get_connection()
    college = conn.execute("SELECT * FROM Colleges WHERE id = ?", (college_id,)).fetchone()
    if not college:
        conn.close()
        return "College not found", 404
    departments = conn.execute("SELECT * FROM Departments WHERE college_id = ?", (college_id,)).fetchall()
    courses = conn.execute("SELECT * FROM Courses WHERE college_id = ?", (college_id,)).fetchall()
    faculty = conn.execute("SELECT * FROM Faculty WHERE college_id = ?", (college_id,)).fetchall()
    admissions = conn.execute("SELECT * FROM Admissions WHERE college_id = ?", (college_id,)).fetchall()
    fees = conn.execute("SELECT * FROM Fee_Structure WHERE college_id = ?", (college_id,)).fetchall()
    facilities = conn.execute("SELECT * FROM Facilities WHERE college_id = ?", (college_id,)).fetchall()
    placements = conn.execute("SELECT * FROM Placements WHERE college_id = ?", (college_id,)).fetchall()
    conn.close()
    return render_template(
        "college_detail.html",
        college=college,
        departments=departments,
        courses=courses,
        faculty=faculty,
        admissions=admissions,
        fees=fees,
        facilities=facilities,
        placements=placements,
    )


@app.route("/chatbot")
def chatbot_page():
    college_id = request.args.get("college_id", type=int) or session.get("selected_college_id")
    conn = get_connection()
    colleges = conn.execute("SELECT id, name, district FROM Colleges ORDER BY name").fetchall()
    selected_college = (
        conn.execute("SELECT * FROM Colleges WHERE id = ?", (college_id,)).fetchone()
        if college_id
        else None
    )
    conn.close()
    return render_template("chatbot.html", colleges=colleges, selected_college=selected_college)


@app.route("/ask", methods=["POST"])
def ask():
    data = request.get_json(silent=True) or {}
    question = (data.get("question") or "").strip()
    college_id = data.get("college_id")
    if college_id is not None and str(college_id).isdigit():
        college_id = int(college_id)
    else:
        college_id = None

    if not question:
        return jsonify({"error": "Question is required."}), 400

    result = find_best_answer(question, college_id=college_id)
    conn = get_connection()
    conn.execute(
        "INSERT INTO Chat_History (student_id, college_id, question, answer, matched_source, similarity_score, is_fallback, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
        (
            session.get("student_id"),
            college_id,
            question,
            result["answer"],
            result["matched_source"],
            result["similarity"],
            1 if result["is_fallback"] else 0,
            now_iso(),
        ),
    )
    conn.commit()
    conn.close()
    return jsonify(result)


@app.route("/student/register", methods=["GET", "POST"])
def student_register():
    conn = get_connection()
    colleges = conn.execute("SELECT id, name, district FROM Colleges ORDER BY name").fetchall()
    error = None
    if request.method == "POST":
        name = request.form.get("name", "").strip()
        usn = request.form.get("usn", "").strip().upper()
        email = request.form.get("email", "").strip().lower()
        password = request.form.get("password", "")
        selected_college_id = request.form.get("selected_college_id", type=int)

        if not name or not usn or not email or len(password) < 6:
            error = "All fields are required and password must be at least 6 characters."
        else:
            existing = conn.execute(
                "SELECT id FROM Students WHERE UPPER(usn) = ? OR LOWER(email) = ?", (usn, email)
            ).fetchone()
            if existing:
                error = "USN or email already registered."
            else:
                cur = conn.execute(
                    "INSERT INTO Students (name, usn, email, password_hash, selected_college_id, created_at) VALUES (?, ?, ?, ?, ?, ?)",
                    (name, usn, email, generate_password_hash(password), selected_college_id, now_iso()),
                )
                conn.commit()
                session["student_id"] = cur.lastrowid
                session["selected_college_id"] = selected_college_id
                conn.close()
                return redirect(url_for("student_dashboard"))
    conn.close()
    return render_template("student_register.html", colleges=colleges, error=error)


@app.route("/student/login", methods=["GET", "POST"])
def student_login():
    error = None
    if request.method == "POST":
        identifier = request.form.get("identifier", "").strip()
        password = request.form.get("password", "")
        conn = get_connection()
        student = conn.execute(
            "SELECT * FROM Students WHERE UPPER(usn) = UPPER(?) OR LOWER(email) = LOWER(?)",
            (identifier, identifier),
        ).fetchone()
        conn.close()
        if student and check_password_hash(student["password_hash"], password):
            session["student_id"] = student["id"]
            session["selected_college_id"] = student["selected_college_id"]
            return redirect(url_for("student_dashboard"))
        error = "Invalid USN/Email or password."
    return render_template("student_login.html", error=error)


@app.route("/student/dashboard", methods=["GET", "POST"])
@student_required
def student_dashboard():
    conn = get_connection()
    if request.method == "POST":
        new_cid = request.form.get("selected_college_id", type=int)
        conn.execute("UPDATE Students SET selected_college_id = ? WHERE id = ?", (new_cid, session["student_id"]))
        conn.commit()
        session["selected_college_id"] = new_cid

    student = conn.execute("SELECT * FROM Students WHERE id = ?", (session["student_id"],)).fetchone()
    colleges = conn.execute("SELECT id, name, district FROM Colleges ORDER BY name").fetchall()
    selected_college = (
        conn.execute("SELECT * FROM Colleges WHERE id = ?", (student["selected_college_id"],)).fetchone()
        if student["selected_college_id"]
        else None
    )
    courses = (
        conn.execute("SELECT * FROM Courses WHERE college_id = ?", (student["selected_college_id"],)).fetchall()
        if student["selected_college_id"]
        else []
    )
    vtu_info = conn.execute("SELECT * FROM VTU_Academic_Information ORDER BY id").fetchall()
    history = conn.execute(
        "SELECT ch.*, c.name as college_name FROM Chat_History ch LEFT JOIN Colleges c ON ch.college_id = c.id WHERE ch.student_id = ? ORDER BY ch.id DESC LIMIT 20",
        (session["student_id"],),
    ).fetchall()
    conn.close()
    return render_template(
        "student_dashboard.html",
        student=student,
        colleges=colleges,
        selected_college=selected_college,
        courses=courses,
        vtu_info=vtu_info,
        history=history,
    )


@app.route("/student/logout")
def student_logout():
    session.pop("student_id", None)
    return redirect(url_for("home"))


@app.route("/admin/login", methods=["GET", "POST"])
def admin_login():
    conn = get_connection()
    has_super = conn.execute("SELECT id FROM College_Admins WHERE role = 'super_admin' LIMIT 1").fetchone() is not None
    error = None

    if request.method == "POST":
        action = request.form.get("action", "login")
        username = request.form.get("username", "").strip()
        password = request.form.get("password", "")
        if action == "claim" and not has_super:
            if len(username) < 3 or len(password) < 6:
                error = "Username (3+ chars) and password (6+ chars) required."
            else:
                conn.execute(
                    "INSERT INTO College_Admins (username, password_hash, role, college_id, email, created_at) VALUES (?, ?, 'super_admin', NULL, '', ?)",
                    (username, generate_password_hash(password), now_iso()),
                )
                conn.commit()
                session["admin_username"] = username
                session["admin_role"] = "super_admin"
                session["admin_college_id"] = None
                conn.close()
                return redirect(url_for("super_admin_dashboard"))
        else:
            admin = conn.execute("SELECT * FROM College_Admins WHERE LOWER(username) = LOWER(?)", (username,)).fetchone()
            if admin and check_password_hash(admin["password_hash"], password):
                session["admin_username"] = admin["username"]
                session["admin_role"] = admin["role"]
                session["admin_college_id"] = admin["college_id"]
                conn.close()
                if admin["role"] == "super_admin":
                    return redirect(url_for("super_admin_dashboard"))
                return redirect(url_for("college_admin_dashboard", college_id=admin["college_id"]))
            error = "Invalid admin username or password."

    conn.close()
    return render_template("admin_login.html", requires_setup=not has_super, error=error)


@app.route("/super-admin", methods=["GET", "POST"])
@super_admin_required
def super_admin_dashboard():
    conn = get_connection()
    if request.method == "POST":
        form_type = request.form.get("form_type")
        if form_type == "add_college":
            conn.execute(
                "INSERT INTO Colleges (college_code, name, district, location, address, contact_number, email, website, category, establishment_year, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                (
                    request.form.get("college_code", "").strip(),
                    request.form.get("name", "").strip(),
                    request.form.get("district", "").strip(),
                    request.form.get("location", "").strip(),
                    request.form.get("address", "").strip(),
                    request.form.get("contact_number", "").strip(),
                    request.form.get("email", "").strip(),
                    request.form.get("website", "").strip(),
                    request.form.get("category", "Affiliated Engineering College").strip(),
                    request.form.get("establishment_year", "").strip(),
                    now_iso(),
                ),
            )
            log_update(conn, None, session["admin_username"], "super_admin", "Colleges", "CREATE", f"Added college {request.form.get('name')}")
            conn.commit()
        elif form_type == "create_college_admin":
            cid = request.form.get("college_id", type=int)
            uname = request.form.get("username", "").strip()
            pwd = request.form.get("password", "")
            if cid and uname and len(pwd) >= 6:
                conn.execute(
                    "INSERT INTO College_Admins (username, password_hash, role, college_id, email, created_at) VALUES (?, ?, 'college_admin', ?, ?, ?)",
                    (uname, generate_password_hash(pwd), cid, request.form.get("email", "").strip(), now_iso()),
                )
                log_update(conn, cid, session["admin_username"], "super_admin", "College_Admins", "CREATE", f"Created College Admin {uname}")
                conn.commit()

    colleges = conn.execute("SELECT * FROM Colleges ORDER BY name").fetchall()
    admins = conn.execute(
        "SELECT a.*, c.name as college_name FROM College_Admins a LEFT JOIN Colleges c ON a.college_id = c.id ORDER BY a.role DESC, a.id ASC"
    ).fetchall()
    updates = conn.execute(
        "SELECT u.*, c.name as college_name FROM College_Update_History u LEFT JOIN Colleges c ON u.college_id = c.id ORDER BY u.id DESC LIMIT 30"
    ).fetchall()
    conn.close()
    return render_template("super_admin_dashboard.html", colleges=colleges, admins=admins, updates=updates)


@app.route("/college-admin/<int:college_id>", methods=["GET", "POST"])
@college_admin_required
def college_admin_dashboard(college_id: int):
    # Strict tenant isolation: College Admin cannot access or update another college
    if session.get("admin_role") == "college_admin" and session.get("admin_college_id") != college_id:
        return "Forbidden: You can only manage your assigned college.", 403

    conn = get_connection()
    college = conn.execute("SELECT * FROM Colleges WHERE id = ?", (college_id,)).fetchone()
    if not college:
        conn.close()
        return "College not found", 404

    if request.method == "POST":
        form_type = request.form.get("form_type")
        ts = now_iso()
        if form_type == "update_profile":
            conn.execute(
                "UPDATE Colleges SET college_code = ?, address = ?, contact_number = ?, email = ?, website = ?, establishment_year = ?, updated_at = ? WHERE id = ?",
                (
                    request.form.get("college_code", "").strip(),
                    request.form.get("address", "").strip(),
                    request.form.get("contact_number", "").strip(),
                    request.form.get("email", "").strip(),
                    request.form.get("website", "").strip(),
                    request.form.get("establishment_year", "").strip(),
                    ts,
                    college_id,
                ),
            )
            log_update(conn, college_id, session["admin_username"], session["admin_role"], "Colleges", "UPDATE", "Updated college profile")
        elif form_type == "add_course":
            conn.execute(
                "INSERT INTO Courses (college_id, course_name, branch, degree_type, duration, intake, scheme_syllabus, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
                (
                    college_id,
                    request.form.get("course_name", "").strip(),
                    request.form.get("branch", "").strip(),
                    request.form.get("degree_type", "UG (B.E.)").strip(),
                    request.form.get("duration", "4 Years").strip(),
                    request.form.get("intake", "Verify with college").strip(),
                    request.form.get("scheme_syllabus", "VTU CBCS Scheme").strip(),
                    ts,
                ),
            )
            log_update(conn, college_id, session["admin_username"], session["admin_role"], "Courses", "CREATE", f"Added course {request.form.get('course_name')}")
        elif form_type == "add_fee":
            conn.execute(
                "INSERT INTO Fee_Structure (college_id, quota_category, course_or_program, annual_fee, notes, updated_at) VALUES (?, ?, ?, ?, ?, ?)",
                (
                    college_id,
                    request.form.get("quota_category", "").strip(),
                    request.form.get("course_or_program", "").strip(),
                    request.form.get("annual_fee", "").strip(),
                    request.form.get("notes", "").strip(),
                    ts,
                ),
            )
            log_update(conn, college_id, session["admin_username"], session["admin_role"], "Fee_Structure", "CREATE", f"Added fee {request.form.get('annual_fee')}")
        conn.commit()
        college = conn.execute("SELECT * FROM Colleges WHERE id = ?", (college_id,)).fetchone()

    courses = conn.execute("SELECT * FROM Courses WHERE college_id = ?", (college_id,)).fetchall()
    departments = conn.execute("SELECT * FROM Departments WHERE college_id = ?", (college_id,)).fetchall()
    fees = conn.execute("SELECT * FROM Fee_Structure WHERE college_id = ?", (college_id,)).fetchall()
    updates = conn.execute("SELECT * FROM College_Update_History WHERE college_id = ? ORDER BY id DESC LIMIT 20", (college_id,)).fetchall()
    conn.close()
    return render_template(
        "college_admin_dashboard.html",
        college=college,
        courses=courses,
        departments=departments,
        fees=fees,
        updates=updates,
    )


@app.route("/admin/logout")
def admin_logout():
    session.pop("admin_username", None)
    session.pop("admin_role", None)
    session.pop("admin_college_id", None)
    return redirect(url_for("home"))


if __name__ == "__main__":
    app.run(debug=True, host="127.0.0.1", port=5000)
