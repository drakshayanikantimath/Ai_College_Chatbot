import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { CollegeConfig, FaqCategory, FaqItem } from '../src/types.ts';
import { DEFAULT_COLLEGE_CONFIG, INITIAL_FAQS } from './seedData.ts';

interface AdminAuthRecord {
  salt: string;
  hash: string;
  claimedAt: string;
}

interface StoreData {
  nextId: number;
  config: CollegeConfig;
  faqs: FaqItem[];
  adminAuth: AdminAuthRecord | null;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.join(DATA_DIR, 'college_store.json');

// Ephemeral fallback signing key if SESSION_SECRET is not set in env
const SIGNING_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16
    ? process.env.SESSION_SECRET
    : crypto.randomBytes(32).toString('hex');

export const VALID_CATEGORIES: FaqCategory[] = [
  'College Information',
  'Admissions',
  'Courses & Departments',
  'Facilities & Campus',
  'VTU Academics',
  'Examinations & Results',
];

function buildInitialStore(): StoreData {
  const now = new Date().toISOString();
  const faqs: FaqItem[] = INITIAL_FAQS.map((item, idx) => ({
    id: idx + 1,
    category: item.category,
    question: item.question,
    keywords: item.keywords,
    answer: item.answer,
    updatedAt: now,
  }));

  return {
    nextId: faqs.length + 1,
    config: { ...DEFAULT_COLLEGE_CONFIG },
    faqs,
    adminAuth: null,
  };
}

function ensureStore(): StoreData {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(STORE_PATH)) {
    const initial = buildInitialStore();
    fs.writeFileSync(STORE_PATH, JSON.stringify(initial, null, 2), 'utf-8');
    return initial;
  }
  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf-8');
    const parsed = JSON.parse(raw) as StoreData;
    if (!Array.isArray(parsed.faqs) || !parsed.config) {
      throw new Error('Malformed store');
    }
    return parsed;
  } catch {
    const fallback = buildInitialStore();
    fs.writeFileSync(STORE_PATH, JSON.stringify(fallback, null, 2), 'utf-8');
    return fallback;
  }
}

function saveStore(data: StoreData): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = `${STORE_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf-8');
  fs.renameSync(tmpPath, STORE_PATH);
}

export function getPublicData(): { config: CollegeConfig; faqs: FaqItem[] } {
  const store = ensureStore();
  return { config: store.config, faqs: store.faqs };
}

export function getAdminAuthStatus(): { requiresInitialSetup: boolean; envPasswordActive: boolean } {
  const envPass = (process.env.ADMIN_PASSWORD ?? '').trim();
  if (envPass.length > 0) {
    return { requiresInitialSetup: false, envPasswordActive: true };
  }
  const store = ensureStore();
  return {
    requiresInitialSetup: store.adminAuth === null,
    envPasswordActive: false,
  };
}

function hashPassword(password: string, saltHex: string): string {
  return crypto.scryptSync(password, Buffer.from(saltHex, 'hex'), 64).toString('hex');
}

export function claimInitialAdminPassword(password: string): { ok: boolean; error?: string } {
  const envPass = (process.env.ADMIN_PASSWORD ?? '').trim();
  if (envPass.length > 0) {
    return { ok: false, error: 'Admin password is already configured by environment variables.' };
  }
  const store = ensureStore();
  if (store.adminAuth !== null) {
    return { ok: false, error: 'Admin password has already been claimed.' };
  }
  if (password.length < 6 || password.length > 128) {
    return { ok: false, error: 'Password must be between 6 and 128 characters.' };
  }
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = hashPassword(password, salt);
  store.adminAuth = {
    salt,
    hash,
    claimedAt: new Date().toISOString(),
  };
  saveStore(store);
  return { ok: true };
}

export function verifyAdminPassword(password: string): boolean {
  const envPass = (process.env.ADMIN_PASSWORD ?? '').trim();
  if (envPass.length > 0) {
    const a = Buffer.from(password, 'utf-8');
    const b = Buffer.from(envPass, 'utf-8');
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  }
  const store = ensureStore();
  if (!store.adminAuth) return false;
  const candidate = Buffer.from(hashPassword(password, store.adminAuth.salt), 'hex');
  const expected = Buffer.from(store.adminAuth.hash, 'hex');
  if (candidate.length !== expected.length) return false;
  return crypto.timingSafeEqual(candidate, expected);
}

export function issueAdminToken(): string {
  const payload = {
    role: 'admin',
    exp: Date.now() + 8 * 60 * 60 * 1000,
    jti: crypto.randomBytes(8).toString('hex'),
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf-8').toString('base64url');
  const sig = crypto.createHmac('sha256', SIGNING_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifyAdminToken(token: string): boolean {
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [encoded, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SIGNING_SECRET).update(encoded).digest('base64url');
  const a = Buffer.from(sig, 'utf-8');
  const b = Buffer.from(expectedSig, 'utf-8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;

  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf-8')) as {
      role?: string;
      exp?: number;
    };
    return payload.role === 'admin' && typeof payload.exp === 'number' && payload.exp > Date.now();
  } catch {
    return false;
  }
}

export function addFaqItem(input: {
  category: FaqCategory;
  question: string;
  keywords: string;
  answer: string;
}): FaqItem {
  const store = ensureStore();
  const item: FaqItem = {
    id: store.nextId++,
    category: input.category,
    question: input.question.trim(),
    keywords: input.keywords.trim(),
    answer: input.answer.trim(),
    updatedAt: new Date().toISOString(),
  };
  store.faqs.unshift(item);
  saveStore(store);
  return item;
}

export function updateFaqItem(
  id: number,
  input: { category: FaqCategory; question: string; keywords: string; answer: string }
): FaqItem | null {
  const store = ensureStore();
  const idx = store.faqs.findIndex((f) => f.id === id);
  if (idx === -1) return null;
  const updated: FaqItem = {
    ...store.faqs[idx],
    category: input.category,
    question: input.question.trim(),
    keywords: input.keywords.trim(),
    answer: input.answer.trim(),
    updatedAt: new Date().toISOString(),
  };
  store.faqs[idx] = updated;
  saveStore(store);
  return updated;
}

export function deleteFaqItem(id: number): boolean {
  const store = ensureStore();
  const prevLen = store.faqs.length;
  store.faqs = store.faqs.filter((f) => f.id !== id);
  if (store.faqs.length === prevLen) return false;
  saveStore(store);
  return true;
}

export function updateCollegeConfig(patch: Partial<CollegeConfig>): CollegeConfig {
  const store = ensureStore();
  const next: CollegeConfig = {
    ...store.config,
    ...patch,
    similarityThreshold:
      typeof patch.similarityThreshold === 'number' &&
      !Number.isNaN(patch.similarityThreshold)
        ? Math.min(0.65, Math.max(0.05, patch.similarityThreshold))
        : store.config.similarityThreshold,
  };
  store.config = next;
  saveStore(store);
  return next;
}
