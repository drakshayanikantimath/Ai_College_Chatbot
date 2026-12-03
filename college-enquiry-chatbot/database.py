import os
import sqlite3
from datetime import datetime

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DB_DIR = os.path.join(BASE_DIR, "database")
DB_PATH = os.path.join(DB_DIR, "college.db")

DEFAULT_CONFIG = {
    "college_name": "Sahyadri Institute of Engineering & Technology",
    "short_name": "SIET",
    "location": "Bengaluru, Karnataka",
    "college_code": "1SI (Update via Admin Dashboard)",
    "timings": "Monday - Friday: 8:30 AM to 4:30 PM | Saturday: 8:30 AM to 1:00 PM",
    "contact_phone": "+91 80 2345 6789",
    "contact_email": "admissions@siet-vtu.edu.in",
    "website_url": "https://www.siet-vtu.edu.in",
    "vtu_scheme": "VTU 2022 CBCS Scheme (Verify latest circulars at vtu.ac.in)",
    "vtu_circular_note": (
        "VTU academic regulations depend on your admission batch, scheme, and official "
        "VTU Belagavi circulars. Please verify with the Exam Section or vtu.ac.in."
    ),
    "similarity_threshold": "0.20",
}

INITIAL_FAQS = [
    # College Information
    (
        "College Information",
        "What is the name and location of the college?",
        "college name address location city karnataka vtu affiliation",
        "{{college_name}} ({{short_name}}) is located in {{location}} and is affiliated to Visvesvaraya Technological University (VTU), Belagavi, and approved by AICTE, New Delhi.",
    ),
    (
        "College Information",
        "Is the college affiliated with VTU Belagavi and AICTE approved?",
        "vtu belagavi affiliation aicte approved university recognition",
        "Yes, {{college_name}} is affiliated to VTU, Belagavi (College Code: {{college_code}}) and approved by AICTE.",
    ),
    (
        "College Information",
        "What are the college timings and office working hours?",
        "college timings working hours open close saturday schedule",
        "College academic and office hours are {{timings}}. Extended library hours are available during VTU examinations.",
    ),
    (
        "College Information",
        "How can I contact the college admission office or helpdesk?",
        "contact number phone email address website helpdesk reach",
        "You can contact {{college_name}} at {{contact_phone}}, email {{contact_email}}, or visit {{website_url}} during working hours ({{timings}}).",
    ),
    (
        "College Information",
        "What is the college code for KCET and COMEDK counselling?",
        "college code kcet cet comedk option entry counselling",
        "The configured institution code is {{college_code}}. Verify the current year KEA KCET / COMEDK seat matrix brochure before option entry.",
    ),
    (
        "College Information",
        "Does the college have qualified faculty and student mentoring?",
        "faculty teachers professors phd hod mentor proctor guidance",
        "All departments at {{college_name}} have experienced Ph.D. and M.Tech faculty members, and every student is assigned a faculty mentor (proctor) for academic guidance.",
    ),
    (
        "College Information",
        "How does the Training and Placement Cell work?",
        "placement training cell companies campus drive internship package",
        "The Training & Placement Cell runs aptitude, coding, and interview preparation programs from the 5th semester onwards and invites IT and core engineering recruiters.",
    ),
    (
        "College Information",
        "Is there an anti-ragging committee and student grievance cell?",
        "anti ragging grievance safety discipline committee campus",
        "Yes, {{college_name}} strictly enforces AICTE and VTU anti-ragging regulations through an active Anti-Ragging Squad and Student Grievance Redressal Cell.",
    ),
    # Courses & Departments
    (
        "Courses & Departments",
        "What undergraduate BE courses and branches are offered?",
        "courses offered branches ug engineering be cse ise ece mech civil ai ml",
        "{{college_name}} offers 4-year VTU B.E. programs in Computer Science & Engineering (CSE), AI & Machine Learning, Information Science (ISE), Electronics & Communication (ECE), Mechanical Engineering, and Civil Engineering.",
    ),
    (
        "Courses & Departments",
        "Are postgraduate MTech, MBA, or MCA programs available?",
        "pg postgraduate mtech mba mca phd research center masters",
        "Postgraduate programs include M.Tech specializations, MBA/MCA (subject to current intake), and VTU-recognized research centers. Email {{contact_email}} for intake details.",
    ),
    (
        "Courses & Departments",
        "What is the duration of the VTU BE engineering degree?",
        "duration years semesters 4 years 8 semesters lateral entry",
        "Regular B.E. takes 4 years (8 semesters) under VTU. Diploma lateral-entry students enter the 3rd semester and complete the degree in 3 years (6 semesters).",
    ),
    (
        "Courses & Departments",
        "What does the CSE department offer?",
        "cse computer science department labs coding software subjects",
        "The CSE department covers Data Structures, Algorithms, OS, DBMS, Networks, Cloud, and AI/ML with modern computing laboratories.",
    ),
    (
        "Courses & Departments",
        "What labs are available in the ECE department?",
        "ece electronics communication vlsi embedded iot labs",
        "The ECE department features Analog/Digital Electronics, Microcontrollers, Embedded Systems, VLSI Design, and Communication labs.",
    ),
    (
        "Courses & Departments",
        "Can VTU students pursue Honours or Minor degree tracks?",
        "honours minor degree extra credits nptel swayam vtu",
        "Eligible VTU students meeting CGPA criteria can opt for B.E. Honours or Minor tracks by completing extra credits via approved courses/NPTEL. Confirm with your department HOD.",
    ),
    (
        "Courses & Departments",
        "Are internships and mini-projects mandatory in VTU engineering?",
        "internship mini project major project final year credits",
        "Yes, VTU schemes include mandatory internships, mini-projects, and a final-year major project evaluated under CIE and SEE.",
    ),
    # Admissions
    (
        "Admissions",
        "What is the admission procedure for BE engineering?",
        "admission process procedure apply kcet comedk management quota",
        "Admissions are conducted through KEA KCET, COMEDK UGET counselling, and Management Quota seats, followed by original document verification and fee payment at {{college_name}}.",
    ),
    (
        "Admissions",
        "What is the eligibility criteria for 1st year BE admission?",
        "eligibility criteria marks puc 12th pcm physics chemistry maths",
        "Applicants must pass 2nd PUC / 10+2 with Physics and Mathematics plus Chemistry/Biotech/Biology/CS/Electronics, scoring at least 45% aggregate (40% for eligible reserved categories of Karnataka).",
    ),
    (
        "Admissions",
        "What is the eligibility for Diploma lateral entry admission?",
        "lateral entry diploma dcet 2nd year 3rd semester",
        "3-year Engineering Diploma holders with at least 45% aggregate marks (40% for reserved categories) and a valid DCET rank are eligible for 3rd-semester lateral entry.",
    ),
    (
        "Admissions",
        "What documents are required for admission?",
        "required documents certificates marks card tc migration aadhaar photos",
        "Required documents include 10th & 12th/PUC marks cards, KCET/COMEDK allotment order & rank card, Transfer Certificate, Study Certificate, Migration Certificate (outside Karnataka/CBSE/ICSE), Caste/Income certificate (if applicable), Aadhaar copy, and passport photos.",
    ),
    (
        "Admissions",
        "What is the fee structure for KCET, COMEDK, and Management seats?",
        "fee structure tuition fees cost kcet comedk management",
        "KCET and COMEDK tuition fees follow official KEA/COMEDK notifications plus VTU university fees. Management quota fees depend on the branch—contact {{contact_phone}} or {{contact_email}}.",
    ),
    (
        "Admissions",
        "Are scholarships and education loan support available?",
        "scholarship ssp nsp aicte education loan bonafide certificate",
        "Yes, the college assists students with SSP, NSP, and AICTE scholarships and issues bonafide and fee-structure letters for bank education loans.",
    ),
    (
        "Admissions",
        "When do college admissions start?",
        "admission dates deadline start open counselling schedule",
        "Enquiries open right after 12th/PUC results (April-May), and KCET/COMEDK admissions follow official KEA and COMEDK counselling calendars.",
    ),
    (
        "Admissions",
        "Can students from other states apply for admission?",
        "outside karnataka other state students comedk management",
        "Yes, out-of-state students can apply via COMEDK UGET or Management Quota seats by submitting a valid Migration Certificate along with PCM marks cards.",
    ),
    # Facilities & Campus
    (
        "Facilities & Campus",
        "What library and digital learning facilities are available?",
        "library books journals ieee e-library reading room",
        "The Central Library offers textbooks, reference sections, previous VTU question papers, IEEE/Springer digital access, and a quiet reading room.",
    ),
    (
        "Facilities & Campus",
        "What computer and laboratory facilities does the college provide?",
        "labs laboratory computer center wifi internet software hardware",
        "Departments have VTU-compliant labs, modern computer centers, licensed engineering software, and campus-wide Wi-Fi.",
    ),
    (
        "Facilities & Campus",
        "Are hostel facilities available for boys and girls?",
        "hostel accommodation boys girls mess rooms food security",
        "Separate boys and girls hostels are available with furnished rooms, hygienic mess dining, 24x7 security, and power backup.",
    ),
    (
        "Facilities & Campus",
        "Does the college provide bus transport facilities?",
        "bus transport shuttle pickup drop routes",
        "Yes, college buses operate across major routes in {{location}} with scheduled morning and evening trips.",
    ),
    (
        "Facilities & Campus",
        "Are canteen, medical, and sports facilities on campus?",
        "canteen food medical first aid sports gym playground",
        "The campus provides a multi-cuisine canteen, first-aid medical room, indoor games hall, and outdoor sports grounds.",
    ),
    (
        "Facilities & Campus",
        "Are student clubs, hackathons, and NSS/NCC activities conducted?",
        "clubs hackathon ieee nss ncc fest coding",
        "Yes, students run IEEE/coding clubs, hackathons, technical fests, and NSS/NCC outreach units.",
    ),
    (
        "Facilities & Campus",
        "Is parking and elevator accessibility available on campus?",
        "parking bike car lift ramp accessibility",
        "Yes, designated student parking and barrier-free ramps and elevators are available across campus blocks.",
    ),
    # VTU Academics
    (
        "VTU Academics",
        "What is the minimum attendance requirement in VTU?",
        "attendance percentage minimum 85 75 shortage condonation",
        "Under {{vtu_scheme}}, VTU generally requires 85% attendance per subject, with condonation up to 75% granted only on approved medical/official grounds. {{vtu_circular_note}}",
    ),
    (
        "VTU Academics",
        "What are CIE and SEE in VTU?",
        "cie see continuous internal evaluation semester end exam",
        "CIE stands for Continuous Internal Evaluation (college tests, assignments, labs), while SEE stands for Semester End Examination conducted by VTU Belagavi.",
    ),
    (
        "VTU Academics",
        "How are internal marks (CIE) and SEE marks distributed in VTU?",
        "internal marks distribution 50 50 40 60 cie see weightage",
        "In VTU 2021/2022 schemes, subjects commonly follow a 50 CIE + 50 SEE split (total 100), whereas 2018 scheme used 40 CIE + 60 SEE. {{vtu_circular_note}}",
    ),
    (
        "VTU Academics",
        "What is the passing criteria for VTU exams?",
        "passing marks criteria minimum cie see aggregate 35 40",
        "Passing typically requires meeting minimum CIE eligibility, minimum SEE marks (commonly 35% of max SEE marks), and 40% combined aggregate. {{vtu_circular_note}}",
    ),
    (
        "VTU Academics",
        "How does the VTU grading system and letter grades work?",
        "grading system letter grade o s a b c p f grade point",
        "VTU uses a 10-point grading system mapping marks to letter grades (O/S, A+, A, B+, B, C, P, and F) and grade points from 10 down to 0.",
    ),
    (
        "VTU Academics",
        "How are SGPA and CGPA calculated in VTU?",
        "sgpa cgpa formula calculation credits grade points",
        "SGPA = Sum(Course Credits x Grade Points) / Total Semester Credits. CGPA is the credit-weighted average across all semesters. Refer to VTU circulars for your batch scheme.",
    ),
    (
        "VTU Academics",
        "How do I convert VTU CGPA to percentage?",
        "convert cgpa percentage formula vtu certificate",
        "Depending on the VTU scheme circular, conversion formulas include Percentage = CGPA x 10 (recent circulars) or (CGPA - 0.75) x 10 (older schemes). Verify the circular for your admission year at vtu.ac.in.",
    ),
    (
        "VTU Academics",
        "Where can I find the VTU academic calendar, scheme, and syllabus?",
        "academic calendar scheme syllabus curriculum pdf vtu.ac.in",
        "Academic calendars, schemes ({{vtu_scheme}}), and subject syllabi are published at vtu.ac.in and shared on department notice boards.",
    ),
    (
        "VTU Academics",
        "What are VTU vertical progression and year-back rules?",
        "vertical progression year back credits backlog carry forward",
        "Vertical progression depends on earned credits and backlog limits defined by VTU circulars for your admission batch. Check with the college Exam Section for current progression rules.",
    ),
    # Examinations & Results
    (
        "Examinations & Results",
        "How can I check VTU semester exam results?",
        "vtu results check online usn portal marks",
        "Visit results.vtu.ac.in and enter your 10-character USN to view subject-wise CIE, SEE, and pass/fail status.",
    ),
    (
        "Examinations & Results",
        "How do I apply for VTU revaluation and photocopy of answer scripts?",
        "revaluation photocopy challenge valuation apply fee",
        "Students can apply via the college Exam Section / VTU portal within the notified schedule after result announcement for photocopy and revaluation.",
    ),
    (
        "Examinations & Results",
        "How do backlog or arrear examinations work in VTU?",
        "backlog supplementary arrear exam fail repeat subject",
        "Students with an F grade in SEE can register for backlog exams in subsequent VTU semester cycles while retaining valid CIE marks.",
    ),
    (
        "Examinations & Results",
        "What happens if a student fails in CIE (internal assessment)?",
        "fail cie low internal marks nssr ne ineligible",
        "If minimum CIE is not secured, the student is marked NSSR/NE and cannot appear for SEE in that subject until re-registering as per VTU rules. {{vtu_circular_note}}",
    ),
    (
        "Examinations & Results",
        "How do I fill VTU exam forms and get my hall ticket?",
        "exam form application fee hall ticket admit card",
        "Exam registration happens through the Exam Section before the deadline; hall tickets are issued once attendance and fee clearances are approved.",
    ),
    (
        "Examinations & Results",
        "What is the maximum duration to complete a VTU BE degree?",
        "maximum duration years 8 years 6 years completion",
        "VTU specifies a maximum completion window (commonly 8 years for regular 4-year B.E. and 6 years for lateral entry, subject to VTU extension circulars).",
    ),
    (
        "Examinations & Results",
        "How to apply for VTU Provisional Degree Certificate (PDC) and transcripts?",
        "pdc provisional degree certificate convocation transcripts",
        "After clearing all semesters, apply online on the VTU Student Services portal for PDC, Transcripts, and Convocation certificates.",
    ),
    (
        "Examinations & Results",
        "What is the VTU First Class with Distinction (FCD) criteria?",
        "fcd first class distinction second class percentage",
        "Typically 70% and above qualifies for First Class with Distinction (FCD) and 60%-69.99% for First Class, subject to scheme backlog rules. {{vtu_circular_note}}",
    ),
    (
        "Examinations & Results",
        "Whom should I contact for USN or marks card corrections?",
        "usn correction name mistake marks card duplicate exam section",
        "Submit a formal application with supporting proofs at the {{college_name}} Exam Section for forwarding to the VTU Regional Office / Belagavi.",
    ),
]


def get_connection():
    os.makedirs(DB_DIR, exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    conn = get_connection()
    cur = conn.cursor()

    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS faqs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            category TEXT NOT NULL,
            question TEXT NOT NULL,
            keywords TEXT NOT NULL DEFAULT '',
            answer TEXT NOT NULL,
            updated_at TEXT NOT NULL
        )
        """
    )

    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS college_config (
            key TEXT PRIMARY KEY,
            value TEXT NOT NULL
        )
        """
    )

    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS admins (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            created_at TEXT NOT NULL
        )
        """
    )

    # Seed config defaults if missing
    for key, value in DEFAULT_CONFIG.items():
        cur.execute(
            "INSERT OR IGNORE INTO college_config (key, value) VALUES (?, ?)",
            (key, value),
        )

    # Seed FAQs only if table is empty
    cur.execute("SELECT COUNT(*) FROM faqs")
    count = cur.fetchone()[0]
    if count == 0:
        now = datetime.utcnow().isoformat()
        cur.executemany(
            "INSERT INTO faqs (category, question, keywords, answer, updated_at) VALUES (?, ?, ?, ?, ?)",
            [(cat, q, kw, ans, now) for (cat, q, kw, ans) in INITIAL_FAQS],
        )

    conn.commit()
    conn.close()


if __name__ == "__main__":
    init_db()
    print(f"Database initialized successfully at: {DB_PATH}")
