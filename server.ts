import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import { runMultiCollegeChatbot } from './server/nlp.ts';
import {
  addCourse,
  addDepartment,
  addFacility,
  addFaculty,
  addFeeStructure,
  claimInitialSuperAdmin,
  createCollege,
  createCollegeAdminAccount,
  createFaq,
  deleteCollege,
  deleteCollegeAdminAccount,
  deleteCourse,
  deleteDepartment,
  deleteFacility,
  deleteFaculty,
  deleteFaq,
  deleteFeeStructure,
  deleteVtuInfo,
  getAdminAuthStatus,
  getAllVtuInfo,
  getCollegeAdminStats,
  getCollegeById,
  getCollegeFullProfile,
  getDb,
  getDirectoryFilters,
  getEnquiries,
  getFaqsForScope,
  getPlatformStats,
  getStudentById,
  getStudentChatHistory,
  getUpdateHistory,
  issueAuthToken,
  listCollegeAdmins,
  listColleges,
  logChatHistory,
  recordUpdateHistory,
  registerStudent,
  updateCollege,
  updateFaq,
  updateStudentSelectedCollege,
  upsertAdmission,
  upsertPlacement,
  upsertVtuInfo,
  VALID_FAQ_CATEGORIES,
  verifyAdminLogin,
  verifyAuthToken,
  verifyStudentLogin,
  type TokenPayload,
} from './server/sqliteDb.ts';
import type { FaqCategory, SourceFileEntry } from './src/types.ts';

const PORT = Number(process.env.PORT) || 3000;
const PYTHON_PROJECT_DIR = path.resolve(process.cwd(), 'college-enquiry-chatbot');

const ALLOWLISTED_SOURCE_FILES: Array<{ relPath: string; language: string; description: string }> = [
  { relPath: 'requirements.txt', language: 'text', description: 'Python dependencies (Flask, scikit-learn, NLTK, Werkzeug)' },
  { relPath: 'database.py', language: 'python', description: '14-table SQLite schema & verified VTU Belagavi regional directory seed' },
  { relPath: 'chatbot.py', language: 'python', description: 'College-scoped NLP preprocessing, TF-IDF Vectorizer & Cosine Similarity' },
  { relPath: 'app.py', language: 'python', description: 'Flask server with Super Admin, College Admin & Student RBAC routes' },
  { relPath: 'README.md', language: 'markdown', description: 'VS Code setup, verification rules & multi-college execution guide' },
  { relPath: 'templates/index.html', language: 'html', description: 'Public multi-college VTU portal home page' },
  { relPath: 'templates/colleges.html', language: 'html', description: 'VTU Belagavi directory search & district/category filter page' },
  { relPath: 'templates/college_detail.html', language: 'html', description: 'Verified institution profile, academics, fees & facilities view' },
  { relPath: 'templates/admin_login.html', language: 'html', description: 'Super Admin & College Admin authentication page' },
  { relPath: 'templates/super_admin_dashboard.html', language: 'html', description: 'Super Admin directory, College Admin & VTU governance dashboard' },
  { relPath: 'templates/college_admin_dashboard.html', language: 'html', description: 'Scoped College Admin dashboard for institution updates' },
  { relPath: 'templates/student_login.html', language: 'html', description: 'Student login page (USN or Email)' },
  { relPath: 'templates/student_register.html', language: 'html', description: 'Student registration with VTU college selection' },
  { relPath: 'templates/student_dashboard.html', language: 'html', description: 'Student dashboard with selected college info, chatbot & history' },
  { relPath: 'templates/chatbot.html', language: 'html', description: 'Interactive college-scoped AI chatbot interface' },
  { relPath: 'static/css/style.css', language: 'css', description: 'Responsive modern stylesheet' },
  { relPath: 'static/js/script.js', language: 'javascript', description: 'Frontend chat handler, college switcher & DOM updates' },
];

interface AuthenticatedRequest extends Request {
  auth?: TokenPayload;
}

function parseBearer(req: Request): TokenPayload | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice('Bearer '.length).trim();
  return verifyAuthToken(token);
}

function requireSuperAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const payload = parseBearer(req);
  if (!payload) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  if (payload.role !== 'super_admin') {
    res.status(403).json({ error: 'Super Admin privileges required for this action.' });
    return;
  }
  req.auth = payload;
  next();
}

function requireCollegeAccess(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const payload = parseBearer(req);
  if (!payload) {
    res.status(401).json({ error: 'Admin authentication required.' });
    return;
  }
  const collegeId = Number(req.params.collegeId);
  if (!Number.isInteger(collegeId) || collegeId <= 0) {
    res.status(400).json({ error: 'Valid college ID is required.' });
    return;
  }
  if (payload.role === 'super_admin') {
    req.auth = payload;
    next();
    return;
  }
  if (payload.role === 'college_admin' && payload.collegeId === collegeId) {
    req.auth = payload;
    next();
    return;
  }
  res.status(403).json({ error: 'Forbidden: You can only view or modify your assigned college.' });
}

function requireStudent(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const payload = parseBearer(req);
  if (!payload || payload.role !== 'student' || !payload.studentId) {
    res.status(401).json({ error: 'Student authentication required.' });
    return;
  }
  req.auth = payload;
  next();
}

function isValidFaqCategory(value: unknown): value is FaqCategory {
  return typeof value === 'string' && (VALID_FAQ_CATEGORIES as string[]).includes(value);
}

async function startServer() {
  getDb();

  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', database: 'sqlite', schema: '14-table-multi-college' });
  });

  // ============================================================================
  // PUBLIC VTU DIRECTORY & BOOTSTRAP ROUTES
  // ============================================================================

  app.get('/api/public/bootstrap', (_req, res) => {
    const colleges = listColleges();
    const filters = getDirectoryFilters();
    const vtuInfo = getAllVtuInfo();
    const globalFaqs = getFaqsForScope(null).filter((f) => f.collegeId === null);

    res.json({
      categories: VALID_FAQ_CATEGORIES,
      districts: filters.districts,
      institutionCategories: filters.categories,
      colleges,
      vtuInfo,
      globalFaqs,
    });
  });

  app.get('/api/colleges', (req, res) => {
    const search = typeof req.query.search === 'string' ? req.query.search : '';
    const district = typeof req.query.district === 'string' ? req.query.district : 'All';
    const category = typeof req.query.category === 'string' ? req.query.category : 'All';
    const branch = typeof req.query.branch === 'string' ? req.query.branch : '';

    const colleges = listColleges({ search, district, category, branch });
    res.json({ colleges });
  });

  app.get('/api/colleges/:collegeId', (req, res) => {
    const collegeId = Number(req.params.collegeId);
    if (!Number.isInteger(collegeId) || collegeId <= 0) {
      res.status(400).json({ error: 'Invalid college ID.' });
      return;
    }
    const profile = getCollegeFullProfile(collegeId);
    if (!profile) {
      res.status(404).json({ error: 'College not found.' });
      return;
    }
    res.json(profile);
  });

  // ============================================================================
  // COLLEGE-SCOPED AI CHATBOT ROUTE
  // ============================================================================

  app.post('/api/chat', (req, res) => {
    const rawQuestion = typeof req.body?.question === 'string' ? req.body.question.trim() : '';
    if (!rawQuestion || rawQuestion.length > 500) {
      res.status(400).json({ error: 'Please enter a valid question (1–500 characters).' });
      return;
    }

    const rawCollegeId = req.body?.collegeId;
    let collegeId: number | null = null;
    if (rawCollegeId !== null && rawCollegeId !== undefined && rawCollegeId !== '') {
      const parsed = Number(rawCollegeId);
      if (!Number.isInteger(parsed) || parsed <= 0) {
        res.status(400).json({ error: 'Invalid college selection.' });
        return;
      }
      collegeId = parsed;
    }

    const collegeProfile = collegeId ? getCollegeFullProfile(collegeId) : null;
    if (collegeId && !collegeProfile) {
      res.status(404).json({ error: 'Selected college not found.' });
      return;
    }

    const vtuInfo = getAllVtuInfo();
    const scopedFaqs =
      collegeId !== null
        ? getFaqsForScope(collegeId)
        : getFaqsForScope(null).filter((f) => f.collegeId === null);

    const result = runMultiCollegeChatbot(rawQuestion, {
      collegeProfile,
      vtuInfo,
      faqs: scopedFaqs,
    });

    const auth = parseBearer(req);
    const studentId = auth?.role === 'student' && auth.studentId ? auth.studentId : null;

    logChatHistory({
      studentId,
      collegeId,
      question: rawQuestion,
      answer: result.answer,
      matchedSource: result.matchedSource,
      similarityScore: result.similarity,
      isFallback: result.isFallback,
    });

    res.json(result);
  });

  // ============================================================================
  // STUDENT AUTHENTICATION & COLLEGE SELECTION ROUTES
  // ============================================================================

  app.post('/api/student/register', (req, res) => {
    const { name, usn, email, password, selectedCollegeId } = req.body ?? {};
    const parsedCollegeId =
      selectedCollegeId !== null && selectedCollegeId !== undefined && selectedCollegeId !== ''
        ? Number(selectedCollegeId)
        : null;

    const result = registerStudent({
      name: typeof name === 'string' ? name : '',
      usn: typeof usn === 'string' ? usn : '',
      email: typeof email === 'string' ? email : '',
      password: typeof password === 'string' ? password : '',
      selectedCollegeId: parsedCollegeId && Number.isInteger(parsedCollegeId) ? parsedCollegeId : null,
    });

    if (!result.ok || !result.student) {
      res.status(400).json({ error: result.error || 'Registration failed.' });
      return;
    }

    const token = issueAuthToken({
      role: 'student',
      sub: result.student.usn,
      studentId: result.student.id,
      collegeId: result.student.selectedCollegeId,
    });

    res.status(201).json({ token, student: result.student });
  });

  app.post('/api/student/login', (req, res) => {
    const identifier = typeof req.body?.identifier === 'string' ? req.body.identifier : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!identifier.trim() || !password) {
      res.status(400).json({ error: 'USN/Email and password are required.' });
      return;
    }

    const student = verifyStudentLogin(identifier, password);
    if (!student) {
      res.status(401).json({ error: 'Invalid USN/Email or password.' });
      return;
    }

    const token = issueAuthToken({
      role: 'student',
      sub: student.usn,
      studentId: student.id,
      collegeId: student.selectedCollegeId,
    });

    res.json({ token, student });
  });

  app.get('/api/student/dashboard', requireStudent, (req: AuthenticatedRequest, res) => {
    const studentId = req.auth!.studentId!;
    const student = getStudentById(studentId);
    if (!student) {
      res.status(404).json({ error: 'Student profile not found.' });
      return;
    }
    const history = getStudentChatHistory(studentId);
    const collegeProfile = student.selectedCollegeId
      ? getCollegeFullProfile(student.selectedCollegeId)
      : null;

    res.json({ student, collegeProfile, history });
  });

  app.put('/api/student/select-college', requireStudent, (req: AuthenticatedRequest, res) => {
    const studentId = req.auth!.studentId!;
    const rawId = req.body?.collegeId;
    const collegeId =
      rawId === null || rawId === undefined || rawId === '' ? null : Number(rawId);

    if (collegeId !== null && (!Number.isInteger(collegeId) || collegeId <= 0)) {
      res.status(400).json({ error: 'Invalid college ID.' });
      return;
    }

    const updated = updateStudentSelectedCollege(studentId, collegeId);
    if (!updated) {
      res.status(404).json({ error: 'Selected college not found.' });
      return;
    }

    const collegeProfile = updated.selectedCollegeId
      ? getCollegeFullProfile(updated.selectedCollegeId)
      : null;
    res.json({ student: updated, collegeProfile });
  });

  // ============================================================================
  // ADMIN AUTHENTICATION ROUTES (Super Admin & College Admin)
  // ============================================================================

  app.get('/api/admin/status', (_req, res) => {
    res.json(getAdminAuthStatus());
  });

  app.post('/api/admin/claim', (req, res) => {
    const username = typeof req.body?.username === 'string' ? req.body.username : 'superadmin';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const email = typeof req.body?.email === 'string' ? req.body.email : '';

    const claimed = claimInitialSuperAdmin(username, password, email);
    if (!claimed.ok || !claimed.admin) {
      res.status(400).json({ error: claimed.error || 'Could not claim Super Admin account.' });
      return;
    }

    const token = issueAuthToken({
      role: 'super_admin',
      sub: claimed.admin.username,
      collegeId: null,
    });
    res.status(201).json({ token, admin: claimed.admin });
  });

  app.post('/api/admin/login', (req, res) => {
    const username = typeof req.body?.username === 'string' ? req.body.username : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!username.trim() || !password) {
      res.status(400).json({ error: 'Username and password are required.' });
      return;
    }

    const admin = verifyAdminLogin(username, password);
    if (!admin) {
      res.status(401).json({ error: 'Invalid admin username or password.' });
      return;
    }

    const token = issueAuthToken({
      role: admin.role,
      sub: admin.username,
      collegeId: admin.collegeId,
    });

    res.json({ token, admin });
  });

  // ============================================================================
  // SUPER ADMIN GOVERNANCE ROUTES
  // ============================================================================

  app.get('/api/super-admin/overview', requireSuperAdmin, (_req, res) => {
    res.json({
      stats: getPlatformStats(),
      colleges: listColleges(),
      admins: listCollegeAdmins(),
      vtuInfo: getAllVtuInfo(),
      globalFaqs: getFaqsForScope(null),
      updateHistory: getUpdateHistory(null),
      enquiries: getEnquiries(null),
    });
  });

  app.post('/api/super-admin/colleges', requireSuperAdmin, (req: AuthenticatedRequest, res) => {
    const body = req.body ?? {};
    if (
      typeof body.name !== 'string' ||
      !body.name.trim() ||
      typeof body.district !== 'string' ||
      !body.district.trim() ||
      typeof body.location !== 'string' ||
      !body.location.trim()
    ) {
      res.status(400).json({ error: 'College name, district, and location are required.' });
      return;
    }
    try {
      const created = createCollege({
        collegeCode: typeof body.collegeCode === 'string' ? body.collegeCode : '',
        name: body.name,
        district: body.district,
        location: body.location,
        address: typeof body.address === 'string' ? body.address : body.location,
        contactNumber: typeof body.contactNumber === 'string' ? body.contactNumber : '',
        email: typeof body.email === 'string' ? body.email : '',
        website: typeof body.website === 'string' ? body.website : '',
        category: typeof body.category === 'string' && body.category.trim() ? body.category : 'Private Unaided',
        establishmentYear: typeof body.establishmentYear === 'string' ? body.establishmentYear : '',
      });
      recordUpdateHistory({
        collegeId: created.id,
        adminUsername: req.auth!.sub,
        adminRole: 'super_admin',
        tableName: 'Colleges',
        action: 'CREATE',
        summary: `Added college "${created.name}" (${created.district})`,
      });
      res.status(201).json(created);
    } catch {
      res.status(400).json({ error: 'A college with this name already exists.' });
    }
  });

  app.delete('/api/super-admin/colleges/:id', requireSuperAdmin, (req: AuthenticatedRequest, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid college ID.' });
      return;
    }
    const existing = getCollegeById(id);
    if (!existing || !deleteCollege(id)) {
      res.status(404).json({ error: 'College not found.' });
      return;
    }
    recordUpdateHistory({
      collegeId: null,
      adminUsername: req.auth!.sub,
      adminRole: 'super_admin',
      tableName: 'Colleges',
      action: 'DELETE',
      summary: `Removed college "${existing.name}"`,
    });
    res.json({ deleted: true });
  });

  app.post('/api/super-admin/admins', requireSuperAdmin, (req: AuthenticatedRequest, res) => {
    const { username, password, collegeId, email } = req.body ?? {};
    const parsedCollegeId = Number(collegeId);
    if (
      typeof username !== 'string' ||
      typeof password !== 'string' ||
      !Number.isInteger(parsedCollegeId) ||
      parsedCollegeId <= 0
    ) {
      res.status(400).json({ error: 'Username, password, and assigned college are required.' });
      return;
    }
    const created = createCollegeAdminAccount({
      username,
      password,
      collegeId: parsedCollegeId,
      email: typeof email === 'string' ? email : '',
    });
    if (!created.ok || !created.admin) {
      res.status(400).json({ error: created.error || 'Could not create College Admin account.' });
      return;
    }
    recordUpdateHistory({
      collegeId: parsedCollegeId,
      adminUsername: req.auth!.sub,
      adminRole: 'super_admin',
      tableName: 'College_Admins',
      action: 'CREATE',
      summary: `Provisioned College Admin "${created.admin.username}" for ${created.admin.collegeName}`,
    });
    res.status(201).json(created.admin);
  });

  app.delete('/api/super-admin/admins/:id', requireSuperAdmin, (req: AuthenticatedRequest, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0 || !deleteCollegeAdminAccount(id)) {
      res.status(404).json({ error: 'College Admin account not found.' });
      return;
    }
    recordUpdateHistory({
      collegeId: null,
      adminUsername: req.auth!.sub,
      adminRole: 'super_admin',
      tableName: 'College_Admins',
      action: 'DELETE',
      summary: `Deleted College Admin #${id}`,
    });
    res.json({ deleted: true });
  });

  app.post('/api/super-admin/vtu-info', requireSuperAdmin, (req: AuthenticatedRequest, res) => {
    const { id, topic, schemeName, details, circularReference, keywords } = req.body ?? {};
    if (typeof topic !== 'string' || !topic.trim() || typeof details !== 'string' || !details.trim()) {
      res.status(400).json({ error: 'Topic and details are required.' });
      return;
    }
    try {
      const record = upsertVtuInfo(id ? Number(id) : null, {
        topic,
        schemeName: typeof schemeName === 'string' ? schemeName : 'VTU Regulations',
        details,
        circularReference: typeof circularReference === 'string' ? circularReference : 'Verify at vtu.ac.in',
        keywords: typeof keywords === 'string' ? keywords : '',
      });
      recordUpdateHistory({
        collegeId: null,
        adminUsername: req.auth!.sub,
        adminRole: 'super_admin',
        tableName: 'VTU_Academic_Information',
        action: id ? 'UPDATE' : 'CREATE',
        summary: `${id ? 'Updated' : 'Added'} VTU rule "${record.topic}"`,
      });
      res.status(id ? 200 : 201).json(record);
    } catch {
      res.status(400).json({ error: 'Could not save VTU academic record (topic must be unique).' });
    }
  });

  app.delete('/api/super-admin/vtu-info/:id', requireSuperAdmin, (req: AuthenticatedRequest, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0 || !deleteVtuInfo(id)) {
      res.status(404).json({ error: 'VTU academic record not found.' });
      return;
    }
    recordUpdateHistory({
      collegeId: null,
      adminUsername: req.auth!.sub,
      adminRole: 'super_admin',
      tableName: 'VTU_Academic_Information',
      action: 'DELETE',
      summary: `Deleted VTU academic record #${id}`,
    });
    res.json({ deleted: true });
  });

  app.post('/api/super-admin/faqs', requireSuperAdmin, (req: AuthenticatedRequest, res) => {
    const { category, question, keywords, answer } = req.body ?? {};
    if (!isValidFaqCategory(category) || typeof question !== 'string' || !question.trim() || typeof answer !== 'string' || !answer.trim()) {
      res.status(400).json({ error: 'Valid category, question, and answer are required.' });
      return;
    }
    const created = createFaq(null, {
      category,
      question,
      keywords: typeof keywords === 'string' ? keywords : '',
      answer,
    });
    recordUpdateHistory({
      collegeId: null,
      adminUsername: req.auth!.sub,
      adminRole: 'super_admin',
      tableName: 'FAQ',
      action: 'CREATE',
      summary: `Added global VTU FAQ "${created.question}"`,
    });
    res.status(201).json(created);
  });

  app.put('/api/super-admin/faqs/:id', requireSuperAdmin, (req: AuthenticatedRequest, res) => {
    const id = Number(req.params.id);
    const { category, question, keywords, answer } = req.body ?? {};
    if (!Number.isInteger(id) || id <= 0 || !isValidFaqCategory(category) || !question?.trim() || !answer?.trim()) {
      res.status(400).json({ error: 'Valid FAQ fields are required.' });
      return;
    }
    const updated = updateFaq(id, null, {
      category,
      question,
      keywords: typeof keywords === 'string' ? keywords : '',
      answer,
    });
    if (!updated) {
      res.status(404).json({ error: 'FAQ not found.' });
      return;
    }
    recordUpdateHistory({
      collegeId: updated.collegeId,
      adminUsername: req.auth!.sub,
      adminRole: 'super_admin',
      tableName: 'FAQ',
      action: 'UPDATE',
      summary: `Updated FAQ "${updated.question}"`,
    });
    res.json(updated);
  });

  app.delete('/api/super-admin/faqs/:id', requireSuperAdmin, (req: AuthenticatedRequest, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0 || !deleteFaq(id, null)) {
      res.status(404).json({ error: 'FAQ not found.' });
      return;
    }
    recordUpdateHistory({
      collegeId: null,
      adminUsername: req.auth!.sub,
      adminRole: 'super_admin',
      tableName: 'FAQ',
      action: 'DELETE',
      summary: `Deleted FAQ #${id}`,
    });
    res.json({ deleted: true });
  });

  // ============================================================================
  // SCOPED COLLEGE MANAGEMENT ROUTES (Super Admin OR Assigned College Admin)
  // ============================================================================

  app.get('/api/colleges/:collegeId/admin-overview', requireCollegeAccess, (req, res) => {
    const collegeId = Number(req.params.collegeId);
    const profile = getCollegeFullProfile(collegeId);
    if (!profile) {
      res.status(404).json({ error: 'College not found.' });
      return;
    }
    res.json({
      profile,
      stats: getCollegeAdminStats(collegeId),
      enquiries: getEnquiries(collegeId),
      updateHistory: getUpdateHistory(collegeId),
    });
  });

  app.put('/api/colleges/:collegeId/profile', requireCollegeAccess, (req: AuthenticatedRequest, res) => {
    const collegeId = Number(req.params.collegeId);
    const body = req.body ?? {};
    if (typeof body.name !== 'string' || !body.name.trim() || typeof body.district !== 'string' || !body.district.trim()) {
      res.status(400).json({ error: 'College name and district are required.' });
      return;
    }
    try {
      const updated = updateCollege(collegeId, {
        collegeCode: typeof body.collegeCode === 'string' ? body.collegeCode : '',
        name: body.name,
        district: body.district,
        location: typeof body.location === 'string' ? body.location : '',
        address: typeof body.address === 'string' ? body.address : '',
        contactNumber: typeof body.contactNumber === 'string' ? body.contactNumber : '',
        email: typeof body.email === 'string' ? body.email : '',
        website: typeof body.website === 'string' ? body.website : '',
        category: typeof body.category === 'string' ? body.category : 'Private Unaided',
        establishmentYear: typeof body.establishmentYear === 'string' ? body.establishmentYear : '',
      });
      if (!updated) {
        res.status(404).json({ error: 'College not found.' });
        return;
      }
      recordUpdateHistory({
        collegeId,
        adminUsername: req.auth!.sub,
        adminRole: req.auth!.role === 'super_admin' ? 'super_admin' : 'college_admin',
        tableName: 'Colleges',
        action: 'UPDATE',
        summary: `Updated general profile for "${updated.name}"`,
      });
      res.json(updated);
    } catch {
      res.status(400).json({ error: 'Could not update college profile (name may conflict).' });
    }
  });

  // Departments
  app.post('/api/colleges/:collegeId/departments', requireCollegeAccess, (req: AuthenticatedRequest, res) => {
    const collegeId = Number(req.params.collegeId);
    const { code, name, description } = req.body ?? {};
    if (typeof code !== 'string' || !code.trim() || typeof name !== 'string' || !name.trim()) {
      res.status(400).json({ error: 'Department code and name are required.' });
      return;
    }
    const created = addDepartment(collegeId, {
      code,
      name,
      description: typeof description === 'string' ? description : '',
    });
    recordUpdateHistory({
      collegeId,
      adminUsername: req.auth!.sub,
      adminRole: req.auth!.role === 'super_admin' ? 'super_admin' : 'college_admin',
      tableName: 'Departments',
      action: 'CREATE',
      summary: `Added department "${created.name}" (${created.code})`,
    });
    res.status(201).json(created);
  });

  app.delete('/api/colleges/:collegeId/departments/:id', requireCollegeAccess, (req: AuthenticatedRequest, res) => {
    const collegeId = Number(req.params.collegeId);
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || !deleteDepartment(id, collegeId)) {
      res.status(404).json({ error: 'Department not found for this college.' });
      return;
    }
    recordUpdateHistory({
      collegeId,
      adminUsername: req.auth!.sub,
      adminRole: req.auth!.role === 'super_admin' ? 'super_admin' : 'college_admin',
      tableName: 'Departments',
      action: 'DELETE',
      summary: `Deleted department #${id}`,
    });
    res.json({ deleted: true });
  });

  // Courses
  app.post('/api/colleges/:collegeId/courses', requireCollegeAccess, (req: AuthenticatedRequest, res) => {
    const collegeId = Number(req.params.collegeId);
    const { courseName, branch, degreeType, duration, intake, schemeSyllabus } = req.body ?? {};
    if (typeof courseName !== 'string' || !courseName.trim()) {
      res.status(400).json({ error: 'Course name is required.' });
      return;
    }
    const created = addCourse(collegeId, {
      courseName,
      branch: typeof branch === 'string' && branch.trim() ? branch : courseName,
      degreeType: typeof degreeType === 'string' && degreeType.trim() ? degreeType : 'UG (B.E.)',
      duration: typeof duration === 'string' && duration.trim() ? duration : '4 Years',
      intake: typeof intake === 'string' && intake.trim() ? intake : 'Verify with college',
      schemeSyllabus: typeof schemeSyllabus === 'string' && schemeSyllabus.trim() ? schemeSyllabus : 'VTU CBCS Scheme',
    });
    recordUpdateHistory({
      collegeId,
      adminUsername: req.auth!.sub,
      adminRole: req.auth!.role === 'super_admin' ? 'super_admin' : 'college_admin',
      tableName: 'Courses',
      action: 'CREATE',
      summary: `Added course "${created.courseName}" (${created.degreeType})`,
    });
    res.status(201).json(created);
  });

  app.delete('/api/colleges/:collegeId/courses/:id', requireCollegeAccess, (req: AuthenticatedRequest, res) => {
    const collegeId = Number(req.params.collegeId);
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || !deleteCourse(id, collegeId)) {
      res.status(404).json({ error: 'Course not found for this college.' });
      return;
    }
    recordUpdateHistory({
      collegeId,
      adminUsername: req.auth!.sub,
      adminRole: req.auth!.role === 'super_admin' ? 'super_admin' : 'college_admin',
      tableName: 'Courses',
      action: 'DELETE',
      summary: `Deleted course #${id}`,
    });
    res.json({ deleted: true });
  });

  // Faculty
  app.post('/api/colleges/:collegeId/faculty', requireCollegeAccess, (req: AuthenticatedRequest, res) => {
    const collegeId = Number(req.params.collegeId);
    const { departmentName, name, designation, qualification, email } = req.body ?? {};
    if (typeof name !== 'string' || !name.trim() || typeof departmentName !== 'string' || !departmentName.trim()) {
      res.status(400).json({ error: 'Faculty name and department are required.' });
      return;
    }
    const created = addFaculty(collegeId, {
      departmentName,
      name,
      designation: typeof designation === 'string' && designation.trim() ? designation : 'Assistant Professor',
      qualification: typeof qualification === 'string' && qualification.trim() ? qualification : 'M.Tech.',
      email: typeof email === 'string' ? email : '',
    });
    recordUpdateHistory({
      collegeId,
      adminUsername: req.auth!.sub,
      adminRole: req.auth!.role === 'super_admin' ? 'super_admin' : 'college_admin',
      tableName: 'Faculty',
      action: 'CREATE',
      summary: `Added faculty "${created.name}" (${created.departmentName})`,
    });
    res.status(201).json(created);
  });

  app.delete('/api/colleges/:collegeId/faculty/:id', requireCollegeAccess, (req: AuthenticatedRequest, res) => {
    const collegeId = Number(req.params.collegeId);
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || !deleteFaculty(id, collegeId)) {
      res.status(404).json({ error: 'Faculty record not found for this college.' });
      return;
    }
    recordUpdateHistory({
      collegeId,
      adminUsername: req.auth!.sub,
      adminRole: req.auth!.role === 'super_admin' ? 'super_admin' : 'college_admin',
      tableName: 'Faculty',
      action: 'DELETE',
      summary: `Deleted faculty #${id}`,
    });
    res.json({ deleted: true });
  });

  // Admissions (Upsert)
  app.put('/api/colleges/:collegeId/admissions', requireCollegeAccess, (req: AuthenticatedRequest, res) => {
    const collegeId = Number(req.params.collegeId);
    const { procedureDetails, eligibilityCriteria, requiredDocuments, admissionCategories, academicCalendar } =
      req.body ?? {};
    if (typeof procedureDetails !== 'string' || !procedureDetails.trim()) {
      res.status(400).json({ error: 'Admission procedure details are required.' });
      return;
    }
    const saved = upsertAdmission(collegeId, {
      procedureDetails,
      eligibilityCriteria: typeof eligibilityCriteria === 'string' ? eligibilityCriteria : '',
      requiredDocuments: typeof requiredDocuments === 'string' ? requiredDocuments : '',
      admissionCategories: typeof admissionCategories === 'string' ? admissionCategories : '',
      academicCalendar: typeof academicCalendar === 'string' ? academicCalendar : '',
    });
    recordUpdateHistory({
      collegeId,
      adminUsername: req.auth!.sub,
      adminRole: req.auth!.role === 'super_admin' ? 'super_admin' : 'college_admin',
      tableName: 'Admissions',
      action: 'UPSERT',
      summary: 'Updated college admission procedures, eligibility & documents',
    });
    res.json(saved);
  });

  // Fee Structure
  app.post('/api/colleges/:collegeId/fees', requireCollegeAccess, (req: AuthenticatedRequest, res) => {
    const collegeId = Number(req.params.collegeId);
    const { quotaCategory, courseOrProgram, annualFee, notes } = req.body ?? {};
    if (typeof quotaCategory !== 'string' || !quotaCategory.trim() || typeof annualFee !== 'string' || !annualFee.trim()) {
      res.status(400).json({ error: 'Quota category and annual fee are required.' });
      return;
    }
    const created = addFeeStructure(collegeId, {
      quotaCategory,
      courseOrProgram: typeof courseOrProgram === 'string' && courseOrProgram.trim() ? courseOrProgram : 'B.E.',
      annualFee,
      notes: typeof notes === 'string' ? notes : '',
    });
    recordUpdateHistory({
      collegeId,
      adminUsername: req.auth!.sub,
      adminRole: req.auth!.role === 'super_admin' ? 'super_admin' : 'college_admin',
      tableName: 'Fee_Structure',
      action: 'CREATE',
      summary: `Added fee "${created.quotaCategory}: ${created.annualFee}"`,
    });
    res.status(201).json(created);
  });

  app.delete('/api/colleges/:collegeId/fees/:id', requireCollegeAccess, (req: AuthenticatedRequest, res) => {
    const collegeId = Number(req.params.collegeId);
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || !deleteFeeStructure(id, collegeId)) {
      res.status(404).json({ error: 'Fee entry not found for this college.' });
      return;
    }
    recordUpdateHistory({
      collegeId,
      adminUsername: req.auth!.sub,
      adminRole: req.auth!.role === 'super_admin' ? 'super_admin' : 'college_admin',
      tableName: 'Fee_Structure',
      action: 'DELETE',
      summary: `Deleted fee structure #${id}`,
    });
    res.json({ deleted: true });
  });

  // Facilities
  app.post('/api/colleges/:collegeId/facilities', requireCollegeAccess, (req: AuthenticatedRequest, res) => {
    const collegeId = Number(req.params.collegeId);
    const { facilityType, title, details } = req.body ?? {};
    if (typeof facilityType !== 'string' || !facilityType.trim() || typeof details !== 'string' || !details.trim()) {
      res.status(400).json({ error: 'Facility type and details are required.' });
      return;
    }
    const created = addFacility(collegeId, {
      facilityType,
      title: typeof title === 'string' && title.trim() ? title : facilityType,
      details,
    });
    recordUpdateHistory({
      collegeId,
      adminUsername: req.auth!.sub,
      adminRole: req.auth!.role === 'super_admin' ? 'super_admin' : 'college_admin',
      tableName: 'Facilities',
      action: 'CREATE',
      summary: `Added facility "${created.facilityType}"`,
    });
    res.status(201).json(created);
  });

  app.delete('/api/colleges/:collegeId/facilities/:id', requireCollegeAccess, (req: AuthenticatedRequest, res) => {
    const collegeId = Number(req.params.collegeId);
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || !deleteFacility(id, collegeId)) {
      res.status(404).json({ error: 'Facility entry not found for this college.' });
      return;
    }
    recordUpdateHistory({
      collegeId,
      adminUsername: req.auth!.sub,
      adminRole: req.auth!.role === 'super_admin' ? 'super_admin' : 'college_admin',
      tableName: 'Facilities',
      action: 'DELETE',
      summary: `Deleted facility #${id}`,
    });
    res.json({ deleted: true });
  });

  // Placements (Upsert)
  app.put('/api/colleges/:collegeId/placements', requireCollegeAccess, (req: AuthenticatedRequest, res) => {
    const collegeId = Number(req.params.collegeId);
    const { placementSummary, visitingCompanies, trainingActivities, internshipOpportunities } = req.body ?? {};
    if (typeof placementSummary !== 'string' || !placementSummary.trim()) {
      res.status(400).json({ error: 'Placement summary is required.' });
      return;
    }
    const saved = upsertPlacement(collegeId, {
      placementSummary,
      visitingCompanies: typeof visitingCompanies === 'string' ? visitingCompanies : '',
      trainingActivities: typeof trainingActivities === 'string' ? trainingActivities : '',
      internshipOpportunities: typeof internshipOpportunities === 'string' ? internshipOpportunities : '',
    });
    recordUpdateHistory({
      collegeId,
      adminUsername: req.auth!.sub,
      adminRole: req.auth!.role === 'super_admin' ? 'super_admin' : 'college_admin',
      tableName: 'Placements',
      action: 'UPSERT',
      summary: 'Updated college placement & training records',
    });
    res.json(saved);
  });

  // College-specific FAQs
  app.post('/api/colleges/:collegeId/faqs', requireCollegeAccess, (req: AuthenticatedRequest, res) => {
    const collegeId = Number(req.params.collegeId);
    const { category, question, keywords, answer } = req.body ?? {};
    if (!isValidFaqCategory(category) || typeof question !== 'string' || !question.trim() || typeof answer !== 'string' || !answer.trim()) {
      res.status(400).json({ error: 'Valid category, question, and answer are required.' });
      return;
    }
    const created = createFaq(collegeId, {
      category,
      question,
      keywords: typeof keywords === 'string' ? keywords : '',
      answer,
    });
    recordUpdateHistory({
      collegeId,
      adminUsername: req.auth!.sub,
      adminRole: req.auth!.role === 'super_admin' ? 'super_admin' : 'college_admin',
      tableName: 'FAQ',
      action: 'CREATE',
      summary: `Added college FAQ "${created.question}"`,
    });
    res.status(201).json(created);
  });

  app.put('/api/colleges/:collegeId/faqs/:id', requireCollegeAccess, (req: AuthenticatedRequest, res) => {
    const collegeId = Number(req.params.collegeId);
    const id = Number(req.params.id);
    const { category, question, keywords, answer } = req.body ?? {};
    if (!Number.isInteger(id) || !isValidFaqCategory(category) || !question?.trim() || !answer?.trim()) {
      res.status(400).json({ error: 'Valid FAQ fields are required.' });
      return;
    }
    const updated = updateFaq(id, collegeId, {
      category,
      question,
      keywords: typeof keywords === 'string' ? keywords : '',
      answer,
    });
    if (!updated) {
      res.status(404).json({ error: 'College FAQ not found.' });
      return;
    }
    recordUpdateHistory({
      collegeId,
      adminUsername: req.auth!.sub,
      adminRole: req.auth!.role === 'super_admin' ? 'super_admin' : 'college_admin',
      tableName: 'FAQ',
      action: 'UPDATE',
      summary: `Updated college FAQ "${updated.question}"`,
    });
    res.json(updated);
  });

  app.delete('/api/colleges/:collegeId/faqs/:id', requireCollegeAccess, (req: AuthenticatedRequest, res) => {
    const collegeId = Number(req.params.collegeId);
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || !deleteFaq(id, collegeId)) {
      res.status(404).json({ error: 'College FAQ not found.' });
      return;
    }
    recordUpdateHistory({
      collegeId,
      adminUsername: req.auth!.sub,
      adminRole: req.auth!.role === 'super_admin' ? 'super_admin' : 'college_admin',
      tableName: 'FAQ',
      action: 'DELETE',
      summary: `Deleted college FAQ #${id}`,
    });
    res.json({ deleted: true });
  });

  // Read allowlisted Python Flask source files
  app.get('/api/source-files', (_req, res) => {
    const files: SourceFileEntry[] = [];
    for (const item of ALLOWLISTED_SOURCE_FILES) {
      const resolved = path.resolve(PYTHON_PROJECT_DIR, item.relPath);
      if (!resolved.startsWith(PYTHON_PROJECT_DIR + path.sep)) continue;
      if (fs.existsSync(resolved)) {
        files.push({
          path: `college-enquiry-chatbot/${item.relPath}`,
          language: item.language,
          description: item.description,
          content: fs.readFileSync(resolved, 'utf-8'),
        });
      }
    }
    res.json({ files });
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(
      `Server listening on http://0.0.0.0:${PORT} (SQLite: ${path.basename(PYTHON_PROJECT_DIR)}/database/college.db)`
    );
  });
}

startServer();
