import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type {
  AdminRole,
  AdmissionRecord,
  ChatHistoryRecord,
  CollegeAdminAccount,
  CollegeFullProfile,
  CollegeRecord,
  CollegeUpdateHistoryRecord,
  CourseRecord,
  DepartmentRecord,
  FacilityRecord,
  FacultyRecord,
  FaqCategory,
  FaqItem,
  FeeStructureRecord,
  PlacementRecord,
  StudentProfile,
  VtuAcademicRecord,
} from '../src/types.ts';
import {
  VERIFIED_SAMPLE_ACADEMICS,
  VERIFIED_VTU_BELAGAVI_COLLEGES,
} from './vtuDirectorySeed.ts';

const DB_DIR = path.resolve(process.cwd(), 'college-enquiry-chatbot', 'database');
export const SQLITE_DB_PATH = path.join(DB_DIR, 'college.db');

const SIGNING_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16
    ? process.env.SESSION_SECRET
    : crypto.randomBytes(32).toString('hex');

export const VALID_FAQ_CATEGORIES: FaqCategory[] = [
  'College Information',
  'Admissions',
  'Courses & Departments',
  'Facilities & Campus',
  'Placements',
  'VTU Academics',
  'Examinations & Results',
];

let dbInstance: DatabaseSync | null = null;

function nowIso(): string {
  return new Date().toISOString();
}

function hashPasswordScrypt(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, Buffer.from(salt, 'hex'), 64).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

function verifyPasswordScrypt(password: string, storedHash: string): boolean {
  const parts = storedHash.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, expectedHex] = parts;
  const candidate = Buffer.from(
    crypto.scryptSync(password, Buffer.from(salt, 'hex'), 64).toString('hex'),
    'hex'
  );
  const expected = Buffer.from(expectedHex, 'hex');
  if (candidate.length !== expected.length) return false;
  return crypto.timingSafeEqual(candidate, expected);
}

export function getDb(): DatabaseSync {
  if (dbInstance) return dbInstance;

  if (!fs.existsSync(DB_DIR)) {
    fs.mkdirSync(DB_DIR, { recursive: true });
  }

  const db = new DatabaseSync(SQLITE_DB_PATH);
  db.exec('PRAGMA foreign_keys = OFF;');

  // Detect previous single-college schema and upgrade cleanly to 14-table multi-college schema
  const hasColleges = db
    .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='Colleges'")
    .get();
  if (!hasColleges) {
    db.exec(`
      DROP TABLE IF EXISTS Chat_History;
      DROP TABLE IF EXISTS FAQ;
      DROP TABLE IF EXISTS VTU_Academic_Information;
      DROP TABLE IF EXISTS Faculty;
      DROP TABLE IF EXISTS Courses;
      DROP TABLE IF EXISTS Departments;
      DROP TABLE IF EXISTS College_Information;
      DROP TABLE IF EXISTS Student;
      DROP TABLE IF EXISTS Admin;
    `);
  }

  db.exec('PRAGMA foreign_keys = ON;');
  db.exec('PRAGMA journal_mode = WAL;');

  db.exec(`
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
  `);

  seedMultiCollegeDatabase(db);
  dbInstance = db;
  return db;
}

function seedMultiCollegeDatabase(db: DatabaseSync): void {
  const ts = nowIso();

  const collegeCount = (db.prepare('SELECT COUNT(*) as c FROM Colleges').get() as { c: number }).c;
  if (collegeCount === 0) {
    const cStmt = db.prepare(
      `INSERT INTO Colleges (college_code, name, district, location, address, contact_number, email, website, category, establishment_year, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );

    for (const c of VERIFIED_VTU_BELAGAVI_COLLEGES) {
      const res = cStmt.run(
        c.collegeCode,
        c.name,
        c.district,
        c.location,
        c.address,
        c.contactNumber,
        c.email,
        c.website,
        c.category,
        c.establishmentYear,
        ts
      );
      const collegeId = Number(res.lastInsertRowid);

      const sampleAcademics = VERIFIED_SAMPLE_ACADEMICS[c.name];
      if (sampleAcademics) {
        const dStmt = db.prepare(
          'INSERT INTO Departments (college_id, code, name, description, updated_at) VALUES (?, ?, ?, ?, ?)'
        );
        for (const dept of sampleAcademics.departments) {
          dStmt.run(collegeId, dept.code, dept.name, dept.description, ts);
        }

        const crStmt = db.prepare(
          'INSERT INTO Courses (college_id, course_name, branch, degree_type, duration, intake, scheme_syllabus, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
        );
        for (const cr of sampleAcademics.courses) {
          crStmt.run(
            collegeId,
            cr.courseName,
            cr.branch,
            cr.degreeType,
            cr.duration,
            cr.intake,
            cr.schemeSyllabus,
            ts
          );
        }
      }
    }
  }

  const vtuCount = (db.prepare('SELECT COUNT(*) as c FROM VTU_Academic_Information').get() as { c: number }).c;
  if (vtuCount === 0) {
    const vtuRows: Array<[string, string, string, string, string]> = [
      [
        'VTU Scheme and Syllabus',
        'VTU 2022 CBCS Scheme (Configurable)',
        'VTU schemes define subject codes, credit distribution, L-T-P hours, and syllabus modules across 8 semesters for VTU-affiliated engineering colleges.',
        'Verify applicable scheme and syllabus PDFs at vtu.ac.in',
        'vtu scheme syllabus curriculum credits subject code pdf',
      ],
      [
        'Attendance Requirements',
        'VTU Belagavi Regulations',
        'Students are generally required to maintain at least 85% attendance in each course, with condonation down to 75% considered only by VTU on valid medical or official grounds.',
        'Verify latest VTU attendance circulars at vtu.ac.in',
        'attendance minimum percentage 85 75 shortage condonation medical',
      ],
      [
        'CIE and SEE Examination Pattern',
        'VTU 2021 / 2022 CBCS Scheme',
        'CIE (Continuous Internal Evaluation) includes internal assessment tests, assignments, quizzes, and lab work conducted by the college. SEE (Semester End Examination) is conducted at semester end by VTU Belagavi.',
        'Check scheme-specific CIE/SEE weightage (e.g., 50+50 or 40+60) on vtu.ac.in',
        'cie see continuous internal evaluation semester end exam internal marks split',
      ],
      [
        'Passing Criteria',
        'VTU CBCS Regulations',
        'Passing requires meeting minimum CIE eligibility, minimum SEE score (commonly 35% of max SEE marks), and combined aggregate (typically 40% total). Exact rules depend on your admission batch and scheme.',
        'Confirm current passing criteria circulars with the Exam Section / vtu.ac.in',
        'passing criteria minimum marks cie see 35 40 pass fail',
      ],
      [
        'Grading System, SGPA and CGPA',
        'VTU 10-Point Credit System',
        'VTU uses a 10-point grading system (O/S, A+, A, B+, B, C, P, F). SGPA = Sum(Course Credits × Grade Points) / Total Semester Credits; CGPA is the credit-weighted average across completed semesters.',
        'Verify CGPA-to-Percentage circular applicable to your batch at vtu.ac.in',
        'grading system letter grade sgpa cgpa formula calculate credits percentage',
      ],
      [
        'VTU Results, Revaluation & Backlogs',
        'VTU Examination Services',
        'VTU publishes semester results at results.vtu.ac.in. Students can apply for script photocopy, revaluation, and backlog/supplementary exams within notified windows.',
        'Check official result and revaluation notifications at vtu.ac.in',
        'results revaluation photocopy backlog arrear supplementary usn',
      ],
      [
        'Academic Calendar, Projects & Internships',
        'VTU Belagavi Academic Calendar',
        'VTU publishes semester start dates, CIE windows, last working days, and SEE timetables at vtu.ac.in. B.E. curricula mandate Societal/Innovation Internships, Industry Internships, Mini-Projects, and Final-Year Major Projects.',
        'Verify current academic calendar and project rubrics at vtu.ac.in',
        'academic calendar timetable project internship mini major final year',
      ],
    ];
    const vStmt = db.prepare(
      'INSERT INTO VTU_Academic_Information (topic, scheme_name, details, circular_reference, keywords, updated_at) VALUES (?, ?, ?, ?, ?, ?)'
    );
    for (const v of vtuRows) {
      vStmt.run(v[0], v[1], v[2], v[3], v[4], ts);
    }
  }

  // Seed university-wide VTU & general KEA/COMEDK FAQs (college_id = NULL)
  const faqCount = (db.prepare('SELECT COUNT(*) as c FROM FAQ').get() as { c: number }).c;
  if (faqCount === 0) {
    const globalFaqs: Array<[FaqCategory, string, string, string]> = [
      ['Admissions', 'What is the general admission procedure for VTU engineering colleges?', 'admission procedure kcet comedk management counselling kea', 'Admissions to B.E. programs in VTU-affiliated colleges in Karnataka occur through KEA KCET counselling, COMEDK UGET counselling, and Management Quota seats, followed by original document verification at the allotted college.'],
      ['Admissions', 'What is the eligibility criteria for 1st year B.E. under VTU?', 'eligibility criteria puc 12th pcm marks percentage', 'Candidates must pass 10+2 / 2nd PUC with Physics and Mathematics as compulsory subjects along with Chemistry/Biotechnology/Biology/Computer Science/Electronics, securing 45% aggregate (40% for eligible Karnataka reserved categories) as per KEA/VTU norms.'],
      ['Admissions', 'What is the eligibility for Diploma Lateral Entry to 2nd year B.E.?', 'lateral entry diploma dcet 3rd semester eligibility', 'Three-year engineering diploma holders with at least 45% aggregate marks (40% for Karnataka reserved categories) and a valid DCET rank are eligible for lateral entry into the 3rd semester.'],
      ['Admissions', 'What documents are generally required for VTU college admission?', 'required documents certificates marks card tc migration aadhaar', 'Keep original and photocopy sets of: 10th & 12th/PUC marks cards, KCET/COMEDK allotment order & rank card, Transfer Certificate, Study Certificate, Migration Certificate (non-Karnataka/CBSE/ICSE), Caste/Income certificate (if applicable), Aadhaar, and passport photos.'],
      ['VTU Academics', 'What is the minimum attendance requirement in VTU?', 'attendance percentage minimum 85 75 shortage condonation', 'Under VTU Belagavi regulations, students are expected to maintain 85% attendance in each subject, with condonation up to 75% considered by the University only on valid medical or official grounds. Verify latest circulars at vtu.ac.in.'],
      ['VTU Academics', 'What are CIE and SEE in VTU?', 'cie see continuous internal evaluation semester end exam', 'CIE is Continuous Internal Evaluation (tests, assignments, quizzes, and lab work conducted by the college), and SEE is Semester End Examination conducted at the end of each semester.'],
      ['VTU Academics', 'What is the passing criteria in VTU exams?', 'passing criteria marks minimum cie see 35 40', 'VTU passing criteria require meeting minimum CIE eligibility, minimum SEE score (commonly 35% of maximum SEE marks), and 40% combined aggregate. Always verify your batch scheme circular on vtu.ac.in.'],
      ['VTU Academics', 'How are SGPA and CGPA calculated in VTU?', 'sgpa cgpa formula calculate credits grade points', 'SGPA = Sum(Course Credits × Grade Points Earned) / Total Semester Credits. CGPA is the credit-weighted average across all semesters completed.'],
      ['VTU Academics', 'How does the VTU grading system work?', 'grading system letter grade o s a b c p f grade points', 'VTU follows a 10-point credit-based grading scale assigning letter grades (O/S, A+, A, B+, B, C, P, F) mapped to grade points from 10 down to 0.'],
      ['VTU Academics', 'How do I convert VTU CGPA to percentage?', 'convert cgpa percentage formula vtu circular', 'Check the official VTU circular for your admission batch (for example, Percentage = CGPA × 10 in newer circulars vs (CGPA - 0.75) × 10 in older schemes) at vtu.ac.in.'],
      ['Examinations & Results', 'How can I check VTU semester exam results?', 'vtu results check online usn portal results.vtu.ac.in', 'VTU-affiliated college students check semester results at results.vtu.ac.in using their 10-character USN.'],
      ['Examinations & Results', 'How do I apply for VTU revaluation and photocopy?', 'revaluation photocopy challenge valuation apply', 'Students apply within the notified post-result schedule through their college Exam Section or VTU portal for answer script photocopy and revaluation.'],
      ['Examinations & Results', 'How do backlog or arrear examinations work in VTU?', 'backlog arrear supplementary exam fail repeat', 'Students scoring an F grade in SEE can register for backlog examinations in subsequent VTU exam cycles while retaining valid CIE marks.'],
      ['Examinations & Results', 'What happens if a student fails in CIE?', 'fail cie internal marks nssr ne ineligible', 'If minimum CIE marks are not secured, the student is marked NSSR/NE and cannot appear for SEE in that subject until re-registering per VTU rules.'],
      ['Examinations & Results', 'Where can I check the VTU academic calendar and syllabus?', 'academic calendar scheme syllabus curriculum pdf', 'Official VTU academic calendars, scheme timetables, and subject syllabi are published at vtu.ac.in.'],
      ['Examinations & Results', 'What are VTU vertical progression and year-back rules?', 'year back vertical progression credits backlog carry forward', 'Vertical progression depends on minimum earned credits and backlog limits notified in VTU circulars for your admission batch. Confirm with your Exam Section.'],
      ['VTU Academics', 'Are internships and projects mandatory in VTU B.E.?', 'internship mini project major project final year credits', 'Yes, VTU B.E. curricula include mandatory Societal/Innovation Internships, Industry Internships, Mini-Projects, and a Final-Year Major Project evaluated under CIE and SEE.'],
    ];
    const qStmt = db.prepare(
      'INSERT INTO FAQ (college_id, category, question, keywords, answer, updated_at) VALUES (NULL, ?, ?, ?, ?, ?)'
    );
    for (const f of globalFaqs) {
      qStmt.run(f[0], f[1], f[2], f[3], ts);
    }
  }
}

// ============================================================================
// AUDIT LOG HELPER
// ============================================================================

export function recordUpdateHistory(entry: {
  collegeId: number | null;
  adminUsername: string;
  adminRole: AdminRole;
  tableName: string;
  action: string;
  summary: string;
}): void {
  const db = getDb();
  db.prepare(
    `INSERT INTO College_Update_History (college_id, admin_username, admin_role, table_name, action, summary, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(
    entry.collegeId,
    entry.adminUsername,
    entry.adminRole,
    entry.tableName,
    entry.action,
    entry.summary,
    nowIso()
  );
}

// ============================================================================
// AUTHENTICATION (Super Admin, College Admin, Student)
// ============================================================================

export function getAdminAuthStatus(): { requiresSuperAdminSetup: boolean; envSuperAdminActive: boolean } {
  const envPass = (process.env.SUPER_ADMIN_PASSWORD ?? process.env.ADMIN_PASSWORD ?? '').trim();
  if (envPass.length > 0) {
    return { requiresSuperAdminSetup: false, envSuperAdminActive: true };
  }
  const db = getDb();
  const row = db
    .prepare("SELECT id FROM College_Admins WHERE role = 'super_admin' LIMIT 1")
    .get();
  return { requiresSuperAdminSetup: !row, envSuperAdminActive: false };
}

export function claimInitialSuperAdmin(
  username: string,
  password: string,
  email = ''
): { ok: boolean; error?: string; admin?: CollegeAdminAccount } {
  const envPass = (process.env.SUPER_ADMIN_PASSWORD ?? process.env.ADMIN_PASSWORD ?? '').trim();
  if (envPass.length > 0) {
    return { ok: false, error: 'Super Admin password is already set via environment secrets.' };
  }
  const db = getDb();
  const existing = db
    .prepare("SELECT id FROM College_Admins WHERE role = 'super_admin' LIMIT 1")
    .get();
  if (existing) {
    return { ok: false, error: 'Super Admin account has already been claimed.' };
  }
  const cleanUser = username.trim() || 'superadmin';
  if (cleanUser.length < 3 || cleanUser.length > 40) {
    return { ok: false, error: 'Username must be between 3 and 40 characters.' };
  }
  if (password.length < 6 || password.length > 128) {
    return { ok: false, error: 'Password must be between 6 and 128 characters.' };
  }
  const ts = nowIso();
  const res = db
    .prepare(
      "INSERT INTO College_Admins (username, password_hash, role, college_id, email, created_at) VALUES (?, ?, 'super_admin', NULL, ?, ?)"
    )
    .run(cleanUser, hashPasswordScrypt(password), email.trim(), ts);

  return {
    ok: true,
    admin: {
      id: Number(res.lastInsertRowid),
      username: cleanUser,
      role: 'super_admin',
      collegeId: null,
      collegeName: null,
      email: email.trim(),
      createdAt: ts,
    },
  };
}

export function verifyAdminLogin(
  username: string,
  password: string
): CollegeAdminAccount | null {
  const cleanUser = username.trim();
  const envPass = (process.env.SUPER_ADMIN_PASSWORD ?? process.env.ADMIN_PASSWORD ?? '').trim();
  if (envPass.length > 0 && cleanUser.toLowerCase() === 'superadmin') {
    const a = Buffer.from(password, 'utf-8');
    const b = Buffer.from(envPass, 'utf-8');
    if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
      return {
        id: 0,
        username: 'superadmin',
        role: 'super_admin',
        collegeId: null,
        collegeName: null,
        email: '',
        createdAt: nowIso(),
      };
    }
  }

  const db = getDb();
  const row = db
    .prepare(
      `SELECT a.id, a.username, a.password_hash, a.role, a.college_id, a.email, a.created_at, c.name as college_name
       FROM College_Admins a
       LEFT JOIN Colleges c ON a.college_id = c.id
       WHERE LOWER(a.username) = LOWER(?)`
    )
    .get(cleanUser) as
    | {
        id: number;
        username: string;
        password_hash: string;
        role: AdminRole;
        college_id: number | null;
        email: string;
        created_at: string;
        college_name: string | null;
      }
    | undefined;

  if (!row) return null;
  if (!verifyPasswordScrypt(password, row.password_hash)) return null;

  return {
    id: row.id,
    username: row.username,
    role: row.role,
    collegeId: row.college_id,
    collegeName: row.college_name,
    email: row.email,
    createdAt: row.created_at,
  };
}

export function createCollegeAdminAccount(input: {
  username: string;
  password: string;
  collegeId: number;
  email: string;
}): { ok: boolean; admin?: CollegeAdminAccount; error?: string } {
  const db = getDb();
  const username = input.username.trim();
  if (username.length < 3 || username.length > 40) {
    return { ok: false, error: 'Username must be 3–40 characters.' };
  }
  if (input.password.length < 6 || input.password.length > 128) {
    return { ok: false, error: 'Password must be 6–128 characters.' };
  }
  const college = db.prepare('SELECT id, name FROM Colleges WHERE id = ?').get(input.collegeId) as
    | { id: number; name: string }
    | undefined;
  if (!college) {
    return { ok: false, error: 'Selected college not found.' };
  }
  const existing = db
    .prepare('SELECT id FROM College_Admins WHERE LOWER(username) = LOWER(?)')
    .get(username);
  if (existing) {
    return { ok: false, error: 'Username already exists.' };
  }
  const ts = nowIso();
  const res = db
    .prepare(
      "INSERT INTO College_Admins (username, password_hash, role, college_id, email, created_at) VALUES (?, ?, 'college_admin', ?, ?, ?)"
    )
    .run(username, hashPasswordScrypt(input.password), input.collegeId, input.email.trim(), ts);

  return {
    ok: true,
    admin: {
      id: Number(res.lastInsertRowid),
      username,
      role: 'college_admin',
      collegeId: input.collegeId,
      collegeName: college.name,
      email: input.email.trim(),
      createdAt: ts,
    },
  };
}

export function listCollegeAdmins(): CollegeAdminAccount[] {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT a.id, a.username, a.role, a.college_id, a.email, a.created_at, c.name as college_name
       FROM College_Admins a
       LEFT JOIN Colleges c ON a.college_id = c.id
       ORDER BY a.role DESC, a.id ASC`
    )
    .all() as Array<{
    id: number;
    username: string;
    role: AdminRole;
    college_id: number | null;
    email: string;
    created_at: string;
    college_name: string | null;
  }>;

  return rows.map((r) => ({
    id: r.id,
    username: r.username,
    role: r.role,
    collegeId: r.college_id,
    collegeName: r.college_name,
    email: r.email,
    createdAt: r.created_at,
  }));
}

export function deleteCollegeAdminAccount(id: number): boolean {
  const db = getDb();
  const res = db
    .prepare("DELETE FROM College_Admins WHERE id = ? AND role = 'college_admin'")
    .run(id);
  return res.changes > 0;
}

export function registerStudent(input: {
  name: string;
  usn: string;
  email: string;
  password: string;
  selectedCollegeId: number | null;
}): { ok: boolean; student?: StudentProfile; error?: string } {
  const db = getDb();
  const name = input.name.trim();
  const usn = input.usn.trim().toUpperCase();
  const email = input.email.trim().toLowerCase();

  if (name.length < 2 || name.length > 80) {
    return { ok: false, error: 'Name must be 2–80 characters.' };
  }
  if (!/^[A-Z0-9]{5,20}$/.test(usn)) {
    return { ok: false, error: 'Please enter a valid VTU USN (5–20 alphanumeric characters).' };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }
  if (input.password.length < 6 || input.password.length > 128) {
    return { ok: false, error: 'Password must be 6–128 characters.' };
  }
  const dup = db
    .prepare('SELECT id FROM Students WHERE LOWER(email) = ? OR UPPER(usn) = ?')
    .get(email, usn);
  if (dup) {
    return { ok: false, error: 'A student with this USN or email is already registered.' };
  }

  let collegeName: string | null = null;
  if (input.selectedCollegeId) {
    const col = db.prepare('SELECT id, name FROM Colleges WHERE id = ?').get(input.selectedCollegeId) as
      | { id: number; name: string }
      | undefined;
    if (!col) {
      return { ok: false, error: 'Selected college does not exist.' };
    }
    collegeName = col.name;
  }

  const ts = nowIso();
  const res = db
    .prepare(
      'INSERT INTO Students (name, usn, email, password_hash, selected_college_id, created_at) VALUES (?, ?, ?, ?, ?, ?)'
    )
    .run(name, usn, email, hashPasswordScrypt(input.password), input.selectedCollegeId, ts);

  return {
    ok: true,
    student: {
      id: Number(res.lastInsertRowid),
      name,
      usn,
      email,
      selectedCollegeId: input.selectedCollegeId,
      selectedCollegeName: collegeName,
      createdAt: ts,
    },
  };
}

export function verifyStudentLogin(identifier: string, password: string): StudentProfile | null {
  const db = getDb();
  const clean = identifier.trim();
  const row = db
    .prepare(
      `SELECT s.id, s.name, s.usn, s.email, s.password_hash, s.selected_college_id, s.created_at, c.name as college_name
       FROM Students s
       LEFT JOIN Colleges c ON s.selected_college_id = c.id
       WHERE LOWER(s.email) = LOWER(?) OR UPPER(s.usn) = UPPER(?)`
    )
    .get(clean, clean) as
    | {
        id: number;
        name: string;
        usn: string;
        email: string;
        password_hash: string;
        selected_college_id: number | null;
        created_at: string;
        college_name: string | null;
      }
    | undefined;

  if (!row) return null;
  if (!verifyPasswordScrypt(password, row.password_hash)) return null;
  return {
    id: row.id,
    name: row.name,
    usn: row.usn,
    email: row.email,
    selectedCollegeId: row.selected_college_id,
    selectedCollegeName: row.college_name,
    createdAt: row.created_at,
  };
}

export function getStudentById(id: number): StudentProfile | null {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT s.id, s.name, s.usn, s.email, s.selected_college_id, s.created_at, c.name as college_name
       FROM Students s
       LEFT JOIN Colleges c ON s.selected_college_id = c.id
       WHERE s.id = ?`
    )
    .get(id) as
    | {
        id: number;
        name: string;
        usn: string;
        email: string;
        selected_college_id: number | null;
        created_at: string;
        college_name: string | null;
      }
    | undefined;
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    usn: row.usn,
    email: row.email,
    selectedCollegeId: row.selected_college_id,
    selectedCollegeName: row.college_name,
    createdAt: row.created_at,
  };
}

export function updateStudentSelectedCollege(
  studentId: number,
  collegeId: number | null
): StudentProfile | null {
  const db = getDb();
  if (collegeId !== null) {
    const exists = db.prepare('SELECT id FROM Colleges WHERE id = ?').get(collegeId);
    if (!exists) return null;
  }
  db.prepare('UPDATE Students SET selected_college_id = ? WHERE id = ?').run(collegeId, studentId);
  return getStudentById(studentId);
}

export interface TokenPayload {
  role: 'super_admin' | 'college_admin' | 'student';
  sub: string;
  collegeId?: number | null;
  studentId?: number;
  exp: number;
}

export function issueAuthToken(payload: Omit<TokenPayload, 'exp'>): string {
  const full: TokenPayload = {
    ...payload,
    exp: Date.now() + 8 * 60 * 60 * 1000,
  };
  const encoded = Buffer.from(JSON.stringify(full), 'utf-8').toString('base64url');
  const sig = crypto.createHmac('sha256', SIGNING_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifyAuthToken(token: string): TokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SIGNING_SECRET).update(encoded).digest('base64url');
  const a = Buffer.from(sig, 'utf-8');
  const b = Buffer.from(expectedSig, 'utf-8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf-8')) as TokenPayload;
    if (typeof payload.exp === 'number' && payload.exp > Date.now()) {
      return payload;
    }
    return null;
  } catch {
    return null;
  }
}

// ============================================================================
// COLLEGE DIRECTORY & COLLEGE-WISE DATA ACCESSORS
// ============================================================================

function mapCollegeRow(r: Record<string, unknown>): CollegeRecord {
  return {
    id: r.id as number,
    collegeCode: r.college_code as string,
    name: r.name as string,
    district: r.district as string,
    location: r.location as string,
    address: r.address as string,
    contactNumber: r.contact_number as string,
    email: r.email as string,
    website: r.website as string,
    category: r.category as string,
    establishmentYear: r.establishment_year as string,
    updatedAt: r.updated_at as string,
  };
}

export function listColleges(filters?: {
  search?: string;
  district?: string;
  category?: string;
  branch?: string;
}): CollegeRecord[] {
  const db = getDb();
  let rows = db.prepare('SELECT * FROM Colleges ORDER BY name ASC').all() as Array<Record<string, unknown>>;

  if (filters?.district && filters.district !== 'All') {
    rows = rows.filter((r) => String(r.district).toLowerCase() === filters.district!.toLowerCase());
  }
  if (filters?.category && filters.category !== 'All') {
    rows = rows.filter((r) => String(r.category).toLowerCase() === filters.category!.toLowerCase());
  }
  if (filters?.search && filters.search.trim()) {
    const q = filters.search.trim().toLowerCase();
    rows = rows.filter(
      (r) =>
        String(r.name).toLowerCase().includes(q) ||
        String(r.location).toLowerCase().includes(q) ||
        String(r.district).toLowerCase().includes(q) ||
        String(r.college_code).toLowerCase().includes(q)
    );
  }
  if (filters?.branch && filters.branch.trim()) {
    const bq = `%${filters.branch.trim()}%`;
    const matchedIds = new Set(
      (
        db
          .prepare(
            `SELECT DISTINCT college_id FROM Courses WHERE LOWER(course_name) LIKE LOWER(?) OR LOWER(branch) LIKE LOWER(?)
             UNION
             SELECT DISTINCT college_id FROM Departments WHERE LOWER(name) LIKE LOWER(?) OR LOWER(code) LIKE LOWER(?)`
          )
          .all(bq, bq, bq, bq) as Array<{ college_id: number }>
      ).map((x) => x.college_id)
    );
    rows = rows.filter((r) => matchedIds.has(r.id as number));
  }

  return rows.map(mapCollegeRow);
}

export function getCollegeById(collegeId: number): CollegeRecord | null {
  const db = getDb();
  const row = db.prepare('SELECT * FROM Colleges WHERE id = ?').get(collegeId) as
    | Record<string, unknown>
    | undefined;
  return row ? mapCollegeRow(row) : null;
}

export function getCollegeFullProfile(collegeId: number): CollegeFullProfile | null {
  const college = getCollegeById(collegeId);
  if (!college) return null;
  const db = getDb();

  const departments = (
    db.prepare('SELECT * FROM Departments WHERE college_id = ? ORDER BY id ASC').all(collegeId) as Array<
      Record<string, unknown>
    >
  ).map((r) => ({
    id: r.id as number,
    collegeId: r.college_id as number,
    code: r.code as string,
    name: r.name as string,
    description: r.description as string,
    updatedAt: r.updated_at as string,
  }));

  const courses = (
    db.prepare('SELECT * FROM Courses WHERE college_id = ? ORDER BY id ASC').all(collegeId) as Array<
      Record<string, unknown>
    >
  ).map((r) => ({
    id: r.id as number,
    collegeId: r.college_id as number,
    courseName: r.course_name as string,
    branch: r.branch as string,
    degreeType: r.degree_type as string,
    duration: r.duration as string,
    intake: r.intake as string,
    schemeSyllabus: r.scheme_syllabus as string,
    updatedAt: r.updated_at as string,
  }));

  const faculty = (
    db.prepare('SELECT * FROM Faculty WHERE college_id = ? ORDER BY id ASC').all(collegeId) as Array<
      Record<string, unknown>
    >
  ).map((r) => ({
    id: r.id as number,
    collegeId: r.college_id as number,
    departmentName: r.department_name as string,
    name: r.name as string,
    designation: r.designation as string,
    qualification: r.qualification as string,
    email: r.email as string,
    updatedAt: r.updated_at as string,
  }));

  const admissions = (
    db.prepare('SELECT * FROM Admissions WHERE college_id = ? ORDER BY id ASC').all(collegeId) as Array<
      Record<string, unknown>
    >
  ).map((r) => ({
    id: r.id as number,
    collegeId: r.college_id as number,
    procedureDetails: r.procedure_details as string,
    eligibilityCriteria: r.eligibility_criteria as string,
    requiredDocuments: r.required_documents as string,
    admissionCategories: r.admission_categories as string,
    academicCalendar: r.academic_calendar as string,
    updatedAt: r.updated_at as string,
  }));

  const fees = (
    db.prepare('SELECT * FROM Fee_Structure WHERE college_id = ? ORDER BY id ASC').all(collegeId) as Array<
      Record<string, unknown>
    >
  ).map((r) => ({
    id: r.id as number,
    collegeId: r.college_id as number,
    quotaCategory: r.quota_category as string,
    courseOrProgram: r.course_or_program as string,
    annualFee: r.annual_fee as string,
    notes: r.notes as string,
    updatedAt: r.updated_at as string,
  }));

  const facilities = (
    db.prepare('SELECT * FROM Facilities WHERE college_id = ? ORDER BY id ASC').all(collegeId) as Array<
      Record<string, unknown>
    >
  ).map((r) => ({
    id: r.id as number,
    collegeId: r.college_id as number,
    facilityType: r.facility_type as string,
    title: r.title as string,
    details: r.details as string,
    updatedAt: r.updated_at as string,
  }));

  const placements = (
    db.prepare('SELECT * FROM Placements WHERE college_id = ? ORDER BY id ASC').all(collegeId) as Array<
      Record<string, unknown>
    >
  ).map((r) => ({
    id: r.id as number,
    collegeId: r.college_id as number,
    placementSummary: r.placement_summary as string,
    visitingCompanies: r.visiting_companies as string,
    trainingActivities: r.training_activities as string,
    internshipOpportunities: r.internship_opportunities as string,
    updatedAt: r.updated_at as string,
  }));

  const faqs = (
    db.prepare('SELECT * FROM FAQ WHERE college_id = ? ORDER BY id DESC').all(collegeId) as Array<
      Record<string, unknown>
    >
  ).map((r) => ({
    id: r.id as number,
    collegeId: r.college_id as number | null,
    collegeName: college.name,
    category: r.category as FaqCategory,
    question: r.question as string,
    keywords: r.keywords as string,
    answer: r.answer as string,
    updatedAt: r.updated_at as string,
  }));

  return {
    college,
    departments,
    courses,
    faculty,
    admissions,
    fees,
    facilities,
    placements,
    faqs,
  };
}

export function createCollege(input: Omit<CollegeRecord, 'id' | 'updatedAt'>): CollegeRecord {
  const db = getDb();
  const ts = nowIso();
  const res = db
    .prepare(
      `INSERT INTO Colleges (college_code, name, district, location, address, contact_number, email, website, category, establishment_year, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      input.collegeCode.trim(),
      input.name.trim(),
      input.district.trim(),
      input.location.trim(),
      input.address.trim(),
      input.contactNumber.trim(),
      input.email.trim(),
      input.website.trim(),
      input.category.trim(),
      input.establishmentYear.trim(),
      ts
    );
  return getCollegeById(Number(res.lastInsertRowid))!;
}

export function updateCollege(
  id: number,
  input: Omit<CollegeRecord, 'id' | 'updatedAt'>
): CollegeRecord | null {
  const db = getDb();
  const ts = nowIso();
  const res = db
    .prepare(
      `UPDATE Colleges
       SET college_code = ?, name = ?, district = ?, location = ?, address = ?, contact_number = ?, email = ?, website = ?, category = ?, establishment_year = ?, updated_at = ?
       WHERE id = ?`
    )
    .run(
      input.collegeCode.trim(),
      input.name.trim(),
      input.district.trim(),
      input.location.trim(),
      input.address.trim(),
      input.contactNumber.trim(),
      input.email.trim(),
      input.website.trim(),
      input.category.trim(),
      input.establishmentYear.trim(),
      ts,
      id
    );
  if (res.changes === 0) return null;
  return getCollegeById(id);
}

export function deleteCollege(id: number): boolean {
  const db = getDb();
  const res = db.prepare('DELETE FROM Colleges WHERE id = ?').run(id);
  return res.changes > 0;
}

// ============================================================================
// COLLEGE-SPECIFIC ENTITY MUTATIONS (All scoped strictly to college_id)
// ============================================================================

export function addDepartment(collegeId: number, input: { code: string; name: string; description: string }): DepartmentRecord {
  const db = getDb();
  const ts = nowIso();
  const res = db
    .prepare('INSERT INTO Departments (college_id, code, name, description, updated_at) VALUES (?, ?, ?, ?, ?)')
    .run(collegeId, input.code.trim().toUpperCase(), input.name.trim(), input.description.trim(), ts);
  return {
    id: Number(res.lastInsertRowid),
    collegeId,
    code: input.code.trim().toUpperCase(),
    name: input.name.trim(),
    description: input.description.trim(),
    updatedAt: ts,
  };
}

export function deleteDepartment(id: number, collegeId: number): boolean {
  const db = getDb();
  return db.prepare('DELETE FROM Departments WHERE id = ? AND college_id = ?').run(id, collegeId).changes > 0;
}

export function addCourse(
  collegeId: number,
  input: Omit<CourseRecord, 'id' | 'collegeId' | 'updatedAt'>
): CourseRecord {
  const db = getDb();
  const ts = nowIso();
  const res = db
    .prepare(
      'INSERT INTO Courses (college_id, course_name, branch, degree_type, duration, intake, scheme_syllabus, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    )
    .run(
      collegeId,
      input.courseName.trim(),
      input.branch.trim(),
      input.degreeType.trim(),
      input.duration.trim(),
      input.intake.trim(),
      input.schemeSyllabus.trim(),
      ts
    );
  return { id: Number(res.lastInsertRowid), collegeId, ...input, updatedAt: ts };
}

export function deleteCourse(id: number, collegeId: number): boolean {
  const db = getDb();
  return db.prepare('DELETE FROM Courses WHERE id = ? AND college_id = ?').run(id, collegeId).changes > 0;
}

export function addFaculty(
  collegeId: number,
  input: Omit<FacultyRecord, 'id' | 'collegeId' | 'updatedAt'>
): FacultyRecord {
  const db = getDb();
  const ts = nowIso();
  const res = db
    .prepare(
      'INSERT INTO Faculty (college_id, department_name, name, designation, qualification, email, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
    )
    .run(
      collegeId,
      input.departmentName.trim(),
      input.name.trim(),
      input.designation.trim(),
      input.qualification.trim(),
      input.email.trim(),
      ts
    );
  return { id: Number(res.lastInsertRowid), collegeId, ...input, updatedAt: ts };
}

export function deleteFaculty(id: number, collegeId: number): boolean {
  const db = getDb();
  return db.prepare('DELETE FROM Faculty WHERE id = ? AND college_id = ?').run(id, collegeId).changes > 0;
}

export function upsertAdmission(
  collegeId: number,
  input: Omit<AdmissionRecord, 'id' | 'collegeId' | 'updatedAt'>
): AdmissionRecord {
  const db = getDb();
  const ts = nowIso();
  const existing = db.prepare('SELECT id FROM Admissions WHERE college_id = ? LIMIT 1').get(collegeId) as
    | { id: number }
    | undefined;
  if (existing) {
    db.prepare(
      `UPDATE Admissions
       SET procedure_details = ?, eligibility_criteria = ?, required_documents = ?, admission_categories = ?, academic_calendar = ?, updated_at = ?
       WHERE id = ? AND college_id = ?`
    ).run(
      input.procedureDetails.trim(),
      input.eligibilityCriteria.trim(),
      input.requiredDocuments.trim(),
      input.admissionCategories.trim(),
      input.academicCalendar.trim(),
      ts,
      existing.id,
      collegeId
    );
    return { id: existing.id, collegeId, ...input, updatedAt: ts };
  }
  const res = db
    .prepare(
      `INSERT INTO Admissions (college_id, procedure_details, eligibility_criteria, required_documents, admission_categories, academic_calendar, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      collegeId,
      input.procedureDetails.trim(),
      input.eligibilityCriteria.trim(),
      input.requiredDocuments.trim(),
      input.admissionCategories.trim(),
      input.academicCalendar.trim(),
      ts
    );
  return { id: Number(res.lastInsertRowid), collegeId, ...input, updatedAt: ts };
}

export function addFeeStructure(
  collegeId: number,
  input: Omit<FeeStructureRecord, 'id' | 'collegeId' | 'updatedAt'>
): FeeStructureRecord {
  const db = getDb();
  const ts = nowIso();
  const res = db
    .prepare(
      'INSERT INTO Fee_Structure (college_id, quota_category, course_or_program, annual_fee, notes, updated_at) VALUES (?, ?, ?, ?, ?, ?)'
    )
    .run(
      collegeId,
      input.quotaCategory.trim(),
      input.courseOrProgram.trim(),
      input.annualFee.trim(),
      input.notes.trim(),
      ts
    );
  return { id: Number(res.lastInsertRowid), collegeId, ...input, updatedAt: ts };
}

export function deleteFeeStructure(id: number, collegeId: number): boolean {
  const db = getDb();
  return db.prepare('DELETE FROM Fee_Structure WHERE id = ? AND college_id = ?').run(id, collegeId).changes > 0;
}

export function addFacility(
  collegeId: number,
  input: Omit<FacilityRecord, 'id' | 'collegeId' | 'updatedAt'>
): FacilityRecord {
  const db = getDb();
  const ts = nowIso();
  const res = db
    .prepare(
      'INSERT INTO Facilities (college_id, facility_type, title, details, updated_at) VALUES (?, ?, ?, ?, ?)'
    )
    .run(collegeId, input.facilityType.trim(), input.title.trim(), input.details.trim(), ts);
  return { id: Number(res.lastInsertRowid), collegeId, ...input, updatedAt: ts };
}

export function deleteFacility(id: number, collegeId: number): boolean {
  const db = getDb();
  return db.prepare('DELETE FROM Facilities WHERE id = ? AND college_id = ?').run(id, collegeId).changes > 0;
}

export function upsertPlacement(
  collegeId: number,
  input: Omit<PlacementRecord, 'id' | 'collegeId' | 'updatedAt'>
): PlacementRecord {
  const db = getDb();
  const ts = nowIso();
  const existing = db.prepare('SELECT id FROM Placements WHERE college_id = ? LIMIT 1').get(collegeId) as
    | { id: number }
    | undefined;
  if (existing) {
    db.prepare(
      `UPDATE Placements
       SET placement_summary = ?, visiting_companies = ?, training_activities = ?, internship_opportunities = ?, updated_at = ?
       WHERE id = ? AND college_id = ?`
    ).run(
      input.placementSummary.trim(),
      input.visitingCompanies.trim(),
      input.trainingActivities.trim(),
      input.internshipOpportunities.trim(),
      ts,
      existing.id,
      collegeId
    );
    return { id: existing.id, collegeId, ...input, updatedAt: ts };
  }
  const res = db
    .prepare(
      `INSERT INTO Placements (college_id, placement_summary, visiting_companies, training_activities, internship_opportunities, updated_at)
       VALUES (?, ?, ?, ?, ?, ?)`
    )
    .run(
      collegeId,
      input.placementSummary.trim(),
      input.visitingCompanies.trim(),
      input.trainingActivities.trim(),
      input.internshipOpportunities.trim(),
      ts
    );
  return { id: Number(res.lastInsertRowid), collegeId, ...input, updatedAt: ts };
}

// ============================================================================
// UNIVERSITY-WIDE VTU ACADEMIC INFO, FAQs, CHAT HISTORY & UPDATE HISTORY
// ============================================================================

export function getAllVtuInfo(): VtuAcademicRecord[] {
  const db = getDb();
  return (
    db.prepare('SELECT * FROM VTU_Academic_Information ORDER BY id ASC').all() as Array<
      Record<string, unknown>
    >
  ).map((r) => ({
    id: r.id as number,
    topic: r.topic as string,
    schemeName: r.scheme_name as string,
    details: r.details as string,
    circularReference: r.circular_reference as string,
    keywords: r.keywords as string,
    updatedAt: r.updated_at as string,
  }));
}

export function upsertVtuInfo(
  id: number | null,
  input: Omit<VtuAcademicRecord, 'id' | 'updatedAt'>
): VtuAcademicRecord {
  const db = getDb();
  const ts = nowIso();
  if (id) {
    db.prepare(
      'UPDATE VTU_Academic_Information SET topic = ?, scheme_name = ?, details = ?, circular_reference = ?, keywords = ?, updated_at = ? WHERE id = ?'
    ).run(
      input.topic.trim(),
      input.schemeName.trim(),
      input.details.trim(),
      input.circularReference.trim(),
      input.keywords.trim(),
      ts,
      id
    );
    return { id, ...input, updatedAt: ts };
  }
  const res = db
    .prepare(
      'INSERT INTO VTU_Academic_Information (topic, scheme_name, details, circular_reference, keywords, updated_at) VALUES (?, ?, ?, ?, ?, ?)'
    )
    .run(
      input.topic.trim(),
      input.schemeName.trim(),
      input.details.trim(),
      input.circularReference.trim(),
      input.keywords.trim(),
      ts
    );
  return { id: Number(res.lastInsertRowid), ...input, updatedAt: ts };
}

export function getFaqsForScope(collegeId: number | null): FaqItem[] {
  const db = getDb();
  const rows = (
    collegeId === null
      ? db
          .prepare(
            `SELECT f.*, c.name as college_name FROM FAQ f LEFT JOIN Colleges c ON f.college_id = c.id ORDER BY f.id DESC`
          )
          .all()
      : db
          .prepare(
            `SELECT f.*, c.name as college_name FROM FAQ f LEFT JOIN Colleges c ON f.college_id = c.id
             WHERE f.college_id = ? OR f.college_id IS NULL ORDER BY f.id DESC`
          )
          .all(collegeId)
  ) as Array<Record<string, unknown>>;

  return rows.map((r) => ({
    id: r.id as number,
    collegeId: (r.college_id as number | null) ?? null,
    collegeName: (r.college_name as string | null) ?? null,
    category: r.category as FaqCategory,
    question: r.question as string,
    keywords: r.keywords as string,
    answer: r.answer as string,
    updatedAt: r.updated_at as string,
  }));
}

export function createFaq(
  collegeId: number | null,
  input: { category: FaqCategory; question: string; keywords: string; answer: string }
): FaqItem {
  const db = getDb();
  const ts = nowIso();
  const res = db
    .prepare('INSERT INTO FAQ (college_id, category, question, keywords, answer, updated_at) VALUES (?, ?, ?, ?, ?, ?)')
    .run(collegeId, input.category, input.question.trim(), input.keywords.trim(), input.answer.trim(), ts);
  return {
    id: Number(res.lastInsertRowid),
    collegeId,
    category: input.category,
    question: input.question.trim(),
    keywords: input.keywords.trim(),
    answer: input.answer.trim(),
    updatedAt: ts,
  };
}

export function updateFaq(
  id: number,
  collegeIdScope: number | null,
  input: { category: FaqCategory; question: string; keywords: string; answer: string }
): FaqItem | null {
  const db = getDb();
  const ts = nowIso();
  const res =
    collegeIdScope === null
      ? db
          .prepare('UPDATE FAQ SET category = ?, question = ?, keywords = ?, answer = ?, updated_at = ? WHERE id = ?')
          .run(input.category, input.question.trim(), input.keywords.trim(), input.answer.trim(), ts, id)
      : db
          .prepare(
            'UPDATE FAQ SET category = ?, question = ?, keywords = ?, answer = ?, updated_at = ? WHERE id = ? AND college_id = ?'
          )
          .run(
            input.category,
            input.question.trim(),
            input.keywords.trim(),
            input.answer.trim(),
            ts,
            id,
            collegeIdScope
          );
  if (res.changes === 0) return null;
  const row = db.prepare('SELECT * FROM FAQ WHERE id = ?').get(id) as Record<string, unknown>;
  return {
    id: row.id as number,
    collegeId: (row.college_id as number | null) ?? null,
    category: row.category as FaqCategory,
    question: row.question as string,
    keywords: row.keywords as string,
    answer: row.answer as string,
    updatedAt: row.updated_at as string,
  };
}

export function deleteFaq(id: number, collegeIdScope: number | null): boolean {
  const db = getDb();
  const res =
    collegeIdScope === null
      ? db.prepare('DELETE FROM FAQ WHERE id = ?').run(id)
      : db.prepare('DELETE FROM FAQ WHERE id = ? AND college_id = ?').run(id, collegeIdScope);
  return res.changes > 0;
}

export function logChatHistory(entry: {
  studentId: number | null;
  collegeId: number | null;
  question: string;
  answer: string;
  matchedSource: string | null;
  similarityScore: number;
  isFallback: boolean;
}): void {
  const db = getDb();
  db.prepare(
    `INSERT INTO Chat_History (student_id, college_id, question, answer, matched_source, similarity_score, is_fallback, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    entry.studentId,
    entry.collegeId,
    entry.question,
    entry.answer,
    entry.matchedSource,
    entry.similarityScore,
    entry.isFallback ? 1 : 0,
    nowIso()
  );
}

export function getStudentChatHistory(studentId: number): ChatHistoryRecord[] {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT ch.*, c.name as college_name
       FROM Chat_History ch
       LEFT JOIN Colleges c ON ch.college_id = c.id
       WHERE ch.student_id = ? ORDER BY ch.id DESC LIMIT 50`
    )
    .all(studentId) as Array<Record<string, unknown>>;

  return rows.map((r) => ({
    id: r.id as number,
    studentId: (r.student_id as number | null) ?? null,
    collegeId: (r.college_id as number | null) ?? null,
    collegeName: (r.college_name as string | null) ?? null,
    question: r.question as string,
    answer: r.answer as string,
    matchedSource: (r.matched_source as string | null) ?? null,
    similarityScore: r.similarity_score as number,
    isFallback: r.is_fallback === 1,
    createdAt: r.created_at as string,
  }));
}

export function getUpdateHistory(collegeId: number | null = null): CollegeUpdateHistoryRecord[] {
  const db = getDb();
  const rows = (
    collegeId === null
      ? db
          .prepare(
            `SELECT u.*, c.name as college_name FROM College_Update_History u LEFT JOIN Colleges c ON u.college_id = c.id ORDER BY u.id DESC LIMIT 60`
          )
          .all()
      : db
          .prepare(
            `SELECT u.*, c.name as college_name FROM College_Update_History u LEFT JOIN Colleges c ON u.college_id = c.id WHERE u.college_id = ? ORDER BY u.id DESC LIMIT 40`
          )
          .all(collegeId)
  ) as Array<Record<string, unknown>>;

  return rows.map((r) => ({
    id: r.id as number,
    collegeId: (r.college_id as number | null) ?? null,
    collegeName: (r.college_name as string | null) ?? null,
    adminUsername: r.admin_username as string,
    adminRole: r.admin_role as AdminRole,
    tableName: r.table_name as string,
    action: r.action as string,
    summary: r.summary as string,
    updatedAt: r.updated_at as string,
  }));
}

export function getEnquiries(collegeId: number | null = null): ChatHistoryRecord[] {
  const db = getDb();
  const rows = (
    collegeId === null
      ? db
          .prepare(
            `SELECT ch.*, s.name as student_name, s.usn as student_usn, c.name as college_name
             FROM Chat_History ch
             LEFT JOIN Students s ON ch.student_id = s.id
             LEFT JOIN Colleges c ON ch.college_id = c.id
             ORDER BY ch.id DESC LIMIT 80`
          )
          .all()
      : db
          .prepare(
            `SELECT ch.*, s.name as student_name, s.usn as student_usn, c.name as college_name
             FROM Chat_History ch
             LEFT JOIN Students s ON ch.student_id = s.id
             LEFT JOIN Colleges c ON ch.college_id = c.id
             WHERE ch.college_id = ?
             ORDER BY ch.id DESC LIMIT 60`
          )
          .all(collegeId)
  ) as Array<Record<string, unknown>>;

  return rows.map((r) => ({
    id: r.id as number,
    studentId: (r.student_id as number | null) ?? null,
    studentName: (r.student_name as string | null) ?? 'Guest Visitor',
    studentUsn: (r.student_usn as string | null) ?? 'Guest',
    collegeId: (r.college_id as number | null) ?? null,
    collegeName: (r.college_name as string | null) ?? 'General VTU',
    question: r.question as string,
    answer: r.answer as string,
    matchedSource: (r.matched_source as string | null) ?? null,
    similarityScore: r.similarity_score as number,
    isFallback: r.is_fallback === 1,
    createdAt: r.created_at as string,
  }));
}

export function deleteVtuInfo(id: number): boolean {
  const db = getDb();
  return db.prepare('DELETE FROM VTU_Academic_Information WHERE id = ?').run(id).changes > 0;
}

export function getDirectoryFilters(): { districts: string[]; categories: string[] } {
  const db = getDb();
  const districts = (
    db.prepare('SELECT DISTINCT district FROM Colleges ORDER BY district ASC').all() as Array<{
      district: string;
    }>
  ).map((r) => r.district);
  const categories = (
    db.prepare('SELECT DISTINCT category FROM Colleges ORDER BY category ASC').all() as Array<{
      category: string;
    }>
  ).map((r) => r.category);
  return { districts, categories };
}

export function getPlatformStats(): {
  totalColleges: number;
  totalCollegeAdmins: number;
  totalStudents: number;
  totalEnquiries: number;
  totalUpdates: number;
  totalFaqs: number;
} {
  const db = getDb();
  const count = (sql: string) => (db.prepare(sql).get() as { c: number }).c;
  return {
    totalColleges: count('SELECT COUNT(*) as c FROM Colleges'),
    totalCollegeAdmins: count("SELECT COUNT(*) as c FROM College_Admins WHERE role = 'college_admin'"),
    totalStudents: count('SELECT COUNT(*) as c FROM Students'),
    totalEnquiries: count('SELECT COUNT(*) as c FROM Chat_History'),
    totalUpdates: count('SELECT COUNT(*) as c FROM College_Update_History'),
    totalFaqs: count('SELECT COUNT(*) as c FROM FAQ'),
  };
}

export function getCollegeAdminStats(collegeId: number): {
  departmentsCount: number;
  coursesCount: number;
  facultyCount: number;
  feesCount: number;
  facilitiesCount: number;
  faqsCount: number;
  enquiriesCount: number;
  studentsSelectedCount: number;
} {
  const db = getDb();
  const count = (sql: string, arg: number) => (db.prepare(sql).get(arg) as { c: number }).c;
  return {
    departmentsCount: count('SELECT COUNT(*) as c FROM Departments WHERE college_id = ?', collegeId),
    coursesCount: count('SELECT COUNT(*) as c FROM Courses WHERE college_id = ?', collegeId),
    facultyCount: count('SELECT COUNT(*) as c FROM Faculty WHERE college_id = ?', collegeId),
    feesCount: count('SELECT COUNT(*) as c FROM Fee_Structure WHERE college_id = ?', collegeId),
    facilitiesCount: count('SELECT COUNT(*) as c FROM Facilities WHERE college_id = ?', collegeId),
    faqsCount: count('SELECT COUNT(*) as c FROM FAQ WHERE college_id = ?', collegeId),
    enquiriesCount: count('SELECT COUNT(*) as c FROM Chat_History WHERE college_id = ?', collegeId),
    studentsSelectedCount: count('SELECT COUNT(*) as c FROM Students WHERE selected_college_id = ?', collegeId),
  };
}

