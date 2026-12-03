import os
import sqlite3
from datetime import datetime, timezone

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DB_DIR = os.path.join(BASE_DIR, "database")
DB_PATH = os.path.join(DB_DIR, "college.db")


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def get_connection() -> sqlite3.Connection:
    os.makedirs(DB_DIR, exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn


VERIFIED_VTU_BELAGAVI_COLLEGES = [
    ("Verify in KEA/VTU Matrix", "A.G.M. Rural College of Engineering and Technology, Varur", "Dharwad", "Varur, Hubballi", "Varur, Dharwad District, Karnataka", "0836-2312071", "Refer to official website", "https://www.agmrcet.ac.in", "Affiliated Engineering College", "Verify via official website"),
    ("Verify in KEA/VTU Matrix", "Angadi Institute of Technology and Management, Belagavi", "Belagavi", "Belagavi", "Savagaon Road, Belagavi, Belagavi District, Karnataka", "0831-2438123", "Refer to official website", "https://www.aitmbgm.ac.in", "Affiliated Engineering College", "Verify via official website"),
    ("Verify in KEA/VTU Matrix", "Angadi School of Architecture", "Belagavi", "Belagavi", "Belagavi, Belagavi District, Karnataka", "0831-2438123", "Refer to official website", "https://www.asabgm.org", "Architecture Institution", "Verify via official website"),
    ("Verify in KEA/VTU Matrix", "Anjuman Institute of Technology and Management, Bhatkal", "Uttara Kannada", "Bhatkal", "Bhatkal, Uttara Kannada District, Karnataka", "08385-226554", "Refer to official website", "https://www.aitm.edu.in", "Affiliated Engineering College", "Verify via official website"),
    ("Verify in KEA/VTU Matrix", "Basav Engineering School of Technology, Zalki", "Vijayapura", "Zalki", "Zalki, Vijayapura District, Karnataka", "08422-282020", "Refer to official website", "https://www.best.edu.in", "Affiliated Engineering College", "Verify via official website"),
    ("Verify in KEA/VTU Matrix", "Bharatesh Institute of Technology, Belagavi", "Belagavi", "Belagavi", "Belagavi, Belagavi District, Karnataka", "0831-2001994", "Refer to official website", "https://www.bharateshtech.org", "Affiliated Engineering College", "Verify via official website"),
    ("Verify in KEA/VTU Matrix", "Biluru Gurubasava Mahaswamiji Institute of Technology, Mudhol", "Bagalkot", "Mudhol", "Mudhol, Bagalkot District, Karnataka", "08350-280404", "Refer to official website", "https://www.bgmitm.ac.in", "Affiliated Engineering College", "Verify via official website"),
    ("2BL (Verify in KEA Matrix)", "BLDEAs V.P. Dr. P.G. Halakatti College of Engineering and Technology, Vijayapura", "Vijayapura", "Vijayapura", "Vijayapura, Vijayapura District, Karnataka", "08352-261120", "Refer to official website", "https://www.bldeacet.ac.in", "Affiliated Engineering College", "Verify via official website"),
    ("Verify in KEA/VTU Matrix", "Government Engineering College, Huvinahadagali", "Ballari", "Huvinahadagali", "Huvinahadagali, Ballari / Vijayanagara Region, Karnataka", "08399-240625", "Refer to official website", "http://dte.karnataka.gov.in/institutes/gechh", "Government Engineering College", "Verify via official website"),
    ("Verify in KEA/VTU Matrix", "Government Engineering College, Talakal", "Koppal", "Talakal", "Talakal, Koppal District, Karnataka", "944997329", "Refer to official website", "https://www.dte.karnataka.gov.in/institutes/gectalakal/", "Government Engineering College", "Verify via official website"),
    ("Verify in KEA/VTU Matrix", "Government Engineering College, Haveri", "Haveri", "Haveri", "Haveri, Haveri District, Karnataka", "08375-296311", "Refer to official website", "https://gec.karnataka.gov.in/gechaveri/public/10/gec-haveri/en", "Government Engineering College", "Verify via official website"),
    ("Verify in KEA/VTU Matrix", "Government Engineering College, Karwar", "Uttara Kannada", "Karwar", "Karwar, Uttara Kannada District, Karnataka", "08382-285332", "Refer to official website", "https://gec.karnataka.gov.in/geckarwar", "Government Engineering College", "Verify via official website"),
    ("Verify in KEA/VTU Matrix", "Government Engineering College, Nargund", "Gadag", "Nargund", "Nargund, Gadag District, Karnataka", "08377-200143", "Refer to official website", "https://dte.karnataka.gov.in/institutes/gecnaragund", "Government Engineering College", "Verify via official website"),
    ("Verify in KEA/VTU Matrix", "Hirasugar Institute of Technology, Nidasoshi", "Belagavi", "Nidasoshi", "Nidasoshi, Belagavi District, Karnataka", "08333-278887", "Refer to official website", "https://www.hsit.ac.in", "Affiliated Engineering College", "Verify via official website"),
    ("Verify in KEA/VTU Matrix", "Jain College of Engineering & Technology, Hubballi", "Dharwad", "Hubballi", "Hubballi, Dharwad District, Karnataka", "0836-6360003186", "Refer to official website", "https://www.jcethbl.edu.in", "Affiliated Engineering College", "Verify via official website"),
    ("Verify in KEA/VTU Matrix", "Jain College of Engineering and Research, Belagavi", "Belagavi", "Belagavi", "Udyambag, Belagavi, Belagavi District, Karnataka", "0831-2483022", "Refer to official website", "https://www.jcer.in", "Affiliated Engineering College", "Verify via official website"),
    ("Verify in KEA/VTU Matrix", "Jain College of Engineering, Belagavi", "Belagavi", "Belagavi", "Hunchanatti Cross, Macche, Belagavi, Belagavi District, Karnataka", "0831-2411192", "Refer to official website", "https://www.jce.ac.in", "Affiliated Engineering College", "Verify via official website"),
    ("Verify in KEA/VTU Matrix", "K.L.E. College of Engineering & Technology, Chikodi", "Belagavi", "Chikodi", "Chikodi, Belagavi District, Karnataka", "08338-257100", "Refer to official website", "https://www.klecet.edu.in", "Affiliated Engineering College", "Verify via official website"),
    ("Verify in KEA/VTU Matrix", "K.L.E. Institute of Technology, Hubballi", "Dharwad", "Hubballi", "Gokul Road, Hubballi, Dharwad District, Karnataka", "0836-2232681", "Refer to official website", "https://www.kleit.ac.in", "Affiliated Engineering College", "Verify via official website"),
    ("Verify in KEA/VTU Matrix", "KLS Vishwanathrao Deshpande Institute of Technology, Haliyal", "Uttara Kannada", "Haliyal", "Udyog Vidya Nagar, Haliyal, Uttara Kannada District, Karnataka", "08284-220861", "Refer to official website", "https://www.klsvdit.edu.in", "Affiliated Engineering College", "Verify via official website"),
    ("Verify in KEA/VTU Matrix", "Malik Sandal Institute of Art & Architecture, Vijayapura", "Vijayapura", "Vijayapura", "Vijayapura, Vijayapura District, Karnataka", "08352-276158", "Refer to official website", "https://www.secab.org", "Architecture Institution", "Verify via official website"),
    ("Verify in KEA/VTU Matrix", "Maratha Mandal's Engineering College, Belagavi", "Belagavi", "Belagavi", "Belagavi, Belagavi District, Karnataka", "0831-2472982", "Refer to official website", "https://www.mmec.edu.in", "Affiliated Engineering College", "Verify via official website"),
    ("Verify in KEA/VTU Matrix", "RTE Society's Rural Engineering College, Hulkoti", "Gadag", "Hulkoti", "Hulkoti, Gadag District, Karnataka", "08372-289097", "Refer to official website", "https://www.rechulkoti.edu.in", "Affiliated Engineering College", "Verify via official website"),
    ("Verify in KEA/VTU Matrix", "S. G. Balekundri Institute of Technology, Belagavi", "Belagavi", "Belagavi", "Shivabasava Nagar, Belagavi, Belagavi District, Karnataka", "0831-2407172", "Refer to official website", "https://www.sgbit.edu.in", "Affiliated Engineering College", "Verify via official website"),
    ("Verify in KEA/VTU Matrix", "SECAB Institute of Engineering & Technology, Vijayapura", "Vijayapura", "Vijayapura", "Vijayapura, Vijayapura District, Karnataka", "08352-276930", "Refer to official website", "https://www.siet.secab.org", "Affiliated Engineering College", "Verify via official website"),
    ("Verify in KEA/VTU Matrix", "Smt. Kamala & Sri Venkappa M. Agadi College of Engineering & Technology, Lakshmeshwar", "Gadag", "Lakshmeshwar", "Lakshmeshwar, Gadag District, Karnataka", "9448120344", "Refer to official website", "https://www.agadiengcollege.com", "Affiliated Engineering College", "Verify via official website"),
    ("Verify in KEA/VTU Matrix", "Sri Taralabalu Jagadguru Institute of Technology, Ranebennur", "Haveri", "Ranebennur", "Ranebennur, Haveri District, Karnataka", "08373-266343", "Refer to official website", "https://www.stjit.ac.in", "Affiliated Engineering College", "Verify via official website"),
    ("Verify in KEA/VTU Matrix", "Tontadarya College of Engineering, Gadag", "Gadag", "Gadag", "Gadag, Gadag District, Karnataka", "08372-236933", "Refer to official website", "https://www.tce.ac.in", "Affiliated Engineering College", "Verify via official website"),
    ("Verify in KEA/VTU Matrix", "VSM's Somashekhar R. Kothiwale Institute of Technology, Nipani", "Belagavi", "Nipani", "Nipani, Belagavi District, Karnataka", "08338-221391", "Refer to official website", "https://www.vsmit.ac.in", "Affiliated Engineering College", "Verify via official website"),
]

VERIFIED_SAMPLE_ACADEMICS = {
    "Angadi Institute of Technology and Management, Belagavi": {
        "departments": [
            ("CSE", "Computer Science & Engineering", "VTU-affiliated B.E. program & VTU Research Center"),
            ("AIDS", "Artificial Intelligence & Data Science", "Undergraduate B.E. department in AI & Data Science"),
            ("RA", "Robotics & Automation Engineering", "Undergraduate B.E. department in Robotics & Automation"),
            ("ECE", "Electronics & Communication Engineering", "VTU-affiliated B.E. program & VTU Research Center"),
            ("EEE", "Electrical & Electronics Engineering", "Undergraduate B.E. & Diploma engineering department"),
            ("ME", "Mechanical Engineering", "B.E., M.Tech (Production Engineering & System Technology), & Research Center"),
            ("CV", "Civil Engineering", "B.E., M.Tech (Waste Management, Health & Safety), & Research Center"),
        ],
        "courses": [
            ("B.E. in Computer Science & Engineering", "CSE", "UG (B.E.)", "4 Years (8 Semesters)", "Verify via KEA/AICTE matrix", "VTU CBCS Scheme (vtu.ac.in)"),
            ("B.E. in Artificial Intelligence & Data Science", "AI & DS", "UG (B.E.)", "4 Years (8 Semesters)", "Verify via KEA/AICTE matrix", "VTU CBCS Scheme (vtu.ac.in)"),
            ("B.E. in Robotics & Automation Engineering", "Robotics & Automation", "UG (B.E.)", "4 Years (8 Semesters)", "Verify via KEA/AICTE matrix", "VTU CBCS Scheme (vtu.ac.in)"),
            ("B.E. in Electronics & Communication Engineering", "ECE", "UG (B.E.)", "4 Years (8 Semesters)", "Verify via KEA/AICTE matrix", "VTU CBCS Scheme (vtu.ac.in)"),
            ("B.E. in Electrical & Electronics Engineering", "EEE", "UG (B.E.)", "4 Years (8 Semesters)", "Verify via KEA/AICTE matrix", "VTU CBCS Scheme (vtu.ac.in)"),
            ("B.E. in Mechanical Engineering", "Mechanical", "UG (B.E.)", "4 Years (8 Semesters)", "Verify via KEA/AICTE matrix", "VTU CBCS Scheme (vtu.ac.in)"),
            ("B.E. in Civil Engineering", "Civil", "UG (B.E.)", "4 Years (8 Semesters)", "Verify via KEA/AICTE matrix", "VTU CBCS Scheme (vtu.ac.in)"),
            ("M.Tech / MBA / MCA Programs", "PG Programs", "PG", "2 Years", "Verify via PGCET/KMAT matrix", "VTU PG Scheme (vtu.ac.in)"),
        ],
    },
}


def init_db() -> None:
    conn = get_connection()
    cur = conn.cursor()

    cur.executescript(
        """
        CREATE TABLE IF NOT EXISTS Colleges (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            college_code TEXT NOT NULL DEFAULT '',
            name TEXT UNIQUE NOT NULL,
            district TEXT NOT NULL,
            location TEXT NOT NULL,
            address TEXT NOT NULL,
            contact_number TEXT NOT NULL,
            email TEXT NOT NULL DEFAULT '',
            website TEXT NOT NULL,
            category TEXT NOT NULL,
            establishment_year TEXT NOT NULL DEFAULT '',
            updated_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS College_Admins (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            role TEXT NOT NULL CHECK(role IN ('super_admin', 'college_admin')),
            college_id INTEGER,
            email TEXT NOT NULL DEFAULT '',
            created_at TEXT NOT NULL,
            FOREIGN KEY (college_id) REFERENCES Colleges(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS Students (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            usn TEXT UNIQUE NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            selected_college_id INTEGER,
            created_at TEXT NOT NULL,
            FOREIGN KEY (selected_college_id) REFERENCES Colleges(id) ON DELETE SET NULL
        );

        CREATE TABLE IF NOT EXISTS Courses (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            college_id INTEGER NOT NULL,
            course_name TEXT NOT NULL,
            branch TEXT NOT NULL,
            degree_type TEXT NOT NULL,
            duration TEXT NOT NULL,
            intake TEXT NOT NULL,
            scheme_syllabus TEXT NOT NULL,
            updated_at TEXT NOT NULL,
            FOREIGN KEY (college_id) REFERENCES Colleges(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS Departments (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            college_id INTEGER NOT NULL,
            code TEXT NOT NULL,
            name TEXT NOT NULL,
            description TEXT NOT NULL,
            updated_at TEXT NOT NULL,
            FOREIGN KEY (college_id) REFERENCES Colleges(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS Faculty (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            college_id INTEGER NOT NULL,
            department_name TEXT NOT NULL,
            name TEXT NOT NULL,
            designation TEXT NOT NULL,
            qualification TEXT NOT NULL,
            email TEXT NOT NULL DEFAULT '',
            updated_at TEXT NOT NULL,
            FOREIGN KEY (college_id) REFERENCES Colleges(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS Admissions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            college_id INTEGER NOT NULL,
            procedure_details TEXT NOT NULL,
            eligibility_criteria TEXT NOT NULL,
            required_documents TEXT NOT NULL,
            admission_categories TEXT NOT NULL,
            academic_calendar TEXT NOT NULL,
            updated_at TEXT NOT NULL,
            FOREIGN KEY (college_id) REFERENCES Colleges(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS Fee_Structure (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            college_id INTEGER NOT NULL,
            quota_category TEXT NOT NULL,
            course_or_program TEXT NOT NULL,
            annual_fee TEXT NOT NULL,
            notes TEXT NOT NULL DEFAULT '',
            updated_at TEXT NOT NULL,
            FOREIGN KEY (college_id) REFERENCES Colleges(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS Facilities (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            college_id INTEGER NOT NULL,
            facility_type TEXT NOT NULL,
            title TEXT NOT NULL,
            details TEXT NOT NULL,
            updated_at TEXT NOT NULL,
            FOREIGN KEY (college_id) REFERENCES Colleges(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS Placements (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            college_id INTEGER NOT NULL,
            placement_summary TEXT NOT NULL,
            visiting_companies TEXT NOT NULL,
            training_activities TEXT NOT NULL,
            internship_opportunities TEXT NOT NULL,
            updated_at TEXT NOT NULL,
            FOREIGN KEY (college_id) REFERENCES Colleges(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS VTU_Academic_Information (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            topic TEXT UNIQUE NOT NULL,
            scheme_name TEXT NOT NULL,
            details TEXT NOT NULL,
            circular_reference TEXT NOT NULL,
            keywords TEXT NOT NULL DEFAULT '',
            updated_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS FAQ (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            college_id INTEGER,
            category TEXT NOT NULL,
            question TEXT NOT NULL,
            keywords TEXT NOT NULL DEFAULT '',
            answer TEXT NOT NULL,
            updated_at TEXT NOT NULL,
            FOREIGN KEY (college_id) REFERENCES Colleges(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS Chat_History (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            student_id INTEGER,
            college_id INTEGER,
            question TEXT NOT NULL,
            answer TEXT NOT NULL,
            matched_source TEXT,
            similarity_score REAL NOT NULL DEFAULT 0,
            is_fallback INTEGER NOT NULL DEFAULT 0,
            created_at TEXT NOT NULL,
            FOREIGN KEY (student_id) REFERENCES Students(id) ON DELETE SET NULL,
            FOREIGN KEY (college_id) REFERENCES Colleges(id) ON DELETE SET NULL
        );

        CREATE TABLE IF NOT EXISTS College_Update_History (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            college_id INTEGER,
            admin_username TEXT NOT NULL,
            admin_role TEXT NOT NULL,
            table_name TEXT NOT NULL,
            action TEXT NOT NULL,
            summary TEXT NOT NULL,
            updated_at TEXT NOT NULL,
            FOREIGN KEY (college_id) REFERENCES Colleges(id) ON DELETE SET NULL
        );
        """
    )

    ts = now_iso()

    if cur.execute("SELECT COUNT(*) FROM Colleges").fetchone()[0] == 0:
        for col in VERIFIED_VTU_BELAGAVI_COLLEGES:
            cur.execute(
                """INSERT INTO Colleges
                (college_code, name, district, location, address, contact_number, email, website, category, establishment_year, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
                (*col, ts),
            )
            college_id = cur.lastrowid
            sample = VERIFIED_SAMPLE_ACADEMICS.get(col[1])
            if sample:
                for dept in sample["departments"]:
                    cur.execute(
                        "INSERT INTO Departments (college_id, code, name, description, updated_at) VALUES (?, ?, ?, ?, ?)",
                        (college_id, *dept, ts),
                    )
                for cr in sample["courses"]:
                    cur.execute(
                        "INSERT INTO Courses (college_id, course_name, branch, degree_type, duration, intake, scheme_syllabus, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
                        (college_id, *cr, ts),
                    )

    if cur.execute("SELECT COUNT(*) FROM VTU_Academic_Information").fetchone()[0] == 0:
        vtu_rows = [
            ("VTU Scheme and Syllabus", "VTU 2022 CBCS Scheme", "VTU schemes define subject codes, credit distribution, and syllabus modules across 8 semesters for VTU-affiliated engineering colleges.", "Verify at vtu.ac.in", "vtu scheme syllabus curriculum credits subject code pdf"),
            ("Attendance Requirements", "VTU Belagavi Regulations", "Students are generally required to maintain at least 85% attendance in each course, with condonation down to 75% considered only on valid medical or official grounds.", "Verify at vtu.ac.in", "attendance minimum percentage 85 75 shortage condonation"),
            ("CIE and SEE Examination Pattern", "VTU 2021 / 2022 CBCS Scheme", "CIE includes internal tests, assignments, and labs conducted by the college; SEE is conducted at semester end by VTU Belagavi.", "Verify at vtu.ac.in", "cie see continuous internal evaluation semester end exam marks"),
            ("Passing Criteria", "VTU CBCS Regulations", "Passing requires minimum CIE eligibility, minimum SEE score (commonly 35% of max SEE marks), and combined aggregate (typically 40%).", "Verify at vtu.ac.in", "passing criteria minimum marks cie see 35 40 pass"),
            ("Grading System, SGPA and CGPA", "VTU 10-Point Credit System", "VTU uses a 10-point grading system (O/S, A+, A, B+, B, C, P, F). SGPA = Sum(Credits * Grade Points) / Total Credits; CGPA is the credit-weighted average across semesters.", "Verify at vtu.ac.in", "grading system letter grade sgpa cgpa formula calculate credits"),
            ("VTU Results, Revaluation & Backlogs", "VTU Examination Services", "VTU semester results are published at results.vtu.ac.in. Photocopy, revaluation, and backlog exams follow VTU circulars.", "Verify at vtu.ac.in", "results revaluation photocopy backlog arrear supplementary usn"),
            ("Academic Calendar, Projects & Internships", "VTU Belagavi Academic Calendar", "VTU publishes semester calendars at vtu.ac.in. B.E. programs include mandatory internships, mini-projects, and final-year major projects.", "Verify at vtu.ac.in", "academic calendar timetable project internship mini major final year"),
        ]
        for row in vtu_rows:
            cur.execute(
                "INSERT INTO VTU_Academic_Information (topic, scheme_name, details, circular_reference, keywords, updated_at) VALUES (?, ?, ?, ?, ?, ?)",
                (*row, ts),
            )

    if cur.execute("SELECT COUNT(*) FROM FAQ").fetchone()[0] == 0:
        global_faqs = [
            ("Admissions", "What is the general admission procedure for VTU engineering colleges?", "admission procedure kcet comedk management counselling kea", "Admissions to B.E. programs in VTU-affiliated colleges occur through KEA KCET counselling, COMEDK UGET counselling, and Management Quota seats, followed by original document verification at the college."),
            ("Admissions", "What is the eligibility criteria for 1st year B.E. under VTU?", "eligibility criteria puc 12th pcm marks percentage", "Pass 10+2 / 2nd PUC with Physics and Mathematics compulsory plus Chemistry/Bio/CS/Electronics with 45% aggregate (40% for eligible Karnataka reserved categories)."),
            ("Admissions", "What documents are generally required for VTU college admission?", "required documents certificates marks card tc migration aadhaar", "Keep 10th & 12th/PUC marks cards, KCET/COMEDK allotment order & rank card, TC, Study Certificate, Migration Certificate (if applicable), Caste/Income certificate, Aadhaar, and photos."),
            ("VTU Academics", "What is the minimum attendance requirement in VTU?", "attendance percentage minimum 85 75 shortage condonation", "Students are expected to maintain 85% attendance in each subject, with condonation up to 75% considered only by VTU on valid medical/official grounds."),
            ("VTU Academics", "What are CIE and SEE in VTU?", "cie see continuous internal evaluation semester end exam", "CIE is Continuous Internal Evaluation conducted by the college; SEE is Semester End Examination conducted at semester end."),
            ("VTU Academics", "How are SGPA and CGPA calculated in VTU?", "sgpa cgpa formula calculate credits grade points", "SGPA = Sum(Course Credits x Grade Points) / Total Semester Credits; CGPA is the credit-weighted average across all completed semesters."),
            ("Examinations & Results", "How can I check VTU semester exam results?", "vtu results check online usn portal results.vtu.ac.in", "VTU-affiliated college students check results at results.vtu.ac.in using their USN."),
            ("Examinations & Results", "How do I apply for VTU revaluation and photocopy?", "revaluation photocopy challenge valuation apply", "Students apply within the notified post-result window through their college Exam Section or VTU portal."),
        ]
        for faq in global_faqs:
            cur.execute(
                "INSERT INTO FAQ (college_id, category, question, keywords, answer, updated_at) VALUES (NULL, ?, ?, ?, ?, ?)",
                (*faq, ts),
            )

    conn.commit()
    conn.close()


if __name__ == "__main__":
    init_db()
    print(f"SQLite 14-table multi-college database initialized at {DB_PATH}")
