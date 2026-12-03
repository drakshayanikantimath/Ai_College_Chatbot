import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import { findBestAnswer, interpolateAnswer } from './server/nlp.ts';
import {
  addFaqItem,
  claimInitialAdminPassword,
  deleteFaqItem,
  getAdminAuthStatus,
  getPublicData,
  issueAdminToken,
  updateCollegeConfig,
  updateFaqItem,
  VALID_CATEGORIES,
  verifyAdminPassword,
  verifyAdminToken,
} from './server/store.ts';
import type { CollegeConfig, FaqCategory, SourceFileEntry } from './src/types.ts';

const PORT = Number(process.env.PORT) || 3000;
const PYTHON_PROJECT_DIR = path.resolve(process.cwd(), 'college-enquiry-chatbot');

const ALLOWLISTED_SOURCE_FILES: Array<{ relPath: string; language: string; description: string }> = [
  {
    relPath: 'requirements.txt',
    language: 'text',
    description: 'Python dependencies (Flask, scikit-learn, NLTK)',
  },
  {
    relPath: 'database.py',
    language: 'python',
    description: 'SQLite database schema initialization & 48 seeded VTU/College FAQs',
  },
  {
    relPath: 'chatbot.py',
    language: 'python',
    description: 'NLP preprocessing, TF-IDF Vectorizer & Cosine Similarity matching engine',
  },
  {
    relPath: 'app.py',
    language: 'python',
    description: 'Flask web server, chatbot /ask endpoint, and Admin CRUD routes',
  },
  {
    relPath: 'templates/index.html',
    language: 'html',
    description: 'Student enquiry chat interface & suggested VTU questions',
  },
  {
    relPath: 'templates/login.html',
    language: 'html',
    description: 'Admin authentication login page',
  },
  {
    relPath: 'templates/admin.html',
    language: 'html',
    description: 'Admin dashboard to add, edit, delete FAQs and update college/VTU settings',
  },
  {
    relPath: 'static/style.css',
    language: 'css',
    description: 'Responsive modern stylesheet for desktop and mobile',
  },
  {
    relPath: 'static/script.js',
    language: 'javascript',
    description: 'Frontend fetch handler, message bubbles, suggestions, and clear-chat logic',
  },
];

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  if (!verifyAdminToken(token)) {
    res.status(401).json({ error: 'Session expired or invalid token.' });
    return;
  }
  next();
}

function isValidCategory(value: unknown): value is FaqCategory {
  return typeof value === 'string' && (VALID_CATEGORIES as string[]).includes(value);
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '256kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.get('/api/public/bootstrap', (_req, res) => {
    const { config, faqs } = getPublicData();
    const interpolatedFaqs = faqs.map((faq) => ({
      ...faq,
      answer: interpolateAnswer(faq.answer, config),
    }));
    res.json({
      config,
      categories: VALID_CATEGORIES,
      faqs: interpolatedFaqs,
    });
  });

  app.post('/api/chat', (req, res) => {
    const rawQuestion = typeof req.body?.question === 'string' ? req.body.question.trim() : '';
    if (!rawQuestion || rawQuestion.length > 500) {
      res.status(400).json({ error: 'Please enter a valid question (1–500 characters).' });
      return;
    }
    const { config, faqs } = getPublicData();
    const result = findBestAnswer(rawQuestion, faqs, config);
    res.json(result);
  });

  app.get('/api/admin/status', (_req, res) => {
    res.json(getAdminAuthStatus());
  });

  app.post('/api/admin/claim', (req, res) => {
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const claimed = claimInitialAdminPassword(password);
    if (!claimed.ok) {
      res.status(400).json({ error: claimed.error });
      return;
    }
    const token = issueAdminToken();
    res.status(201).json({ token });
  });

  app.post('/api/admin/login', (req, res) => {
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!password) {
      res.status(400).json({ error: 'Password is required.' });
      return;
    }
    if (!verifyAdminPassword(password)) {
      res.status(401).json({ error: 'Invalid admin password.' });
      return;
    }
    const token = issueAdminToken();
    res.json({ token });
  });

  app.get('/api/admin/faqs', requireAdmin, (_req, res) => {
    const { config, faqs } = getPublicData();
    res.json({ config, faqs });
  });

  app.post('/api/admin/faqs', requireAdmin, (req, res) => {
    const { category, question, keywords, answer } = req.body ?? {};
    if (
      !isValidCategory(category) ||
      typeof question !== 'string' ||
      question.trim().length < 5 ||
      typeof answer !== 'string' ||
      answer.trim().length < 5
    ) {
      res.status(400).json({ error: 'Valid category, question, and answer are required.' });
      return;
    }
    const created = addFaqItem({
      category,
      question,
      keywords: typeof keywords === 'string' ? keywords : '',
      answer,
    });
    res.status(201).json(created);
  });

  app.put('/api/admin/faqs/:id', requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid FAQ ID.' });
      return;
    }
    const { category, question, keywords, answer } = req.body ?? {};
    if (
      !isValidCategory(category) ||
      typeof question !== 'string' ||
      question.trim().length < 5 ||
      typeof answer !== 'string' ||
      answer.trim().length < 5
    ) {
      res.status(400).json({ error: 'Valid category, question, and answer are required.' });
      return;
    }
    const updated = updateFaqItem(id, {
      category,
      question,
      keywords: typeof keywords === 'string' ? keywords : '',
      answer,
    });
    if (!updated) {
      res.status(404).json({ error: 'FAQ not found.' });
      return;
    }
    res.json(updated);
  });

  app.delete('/api/admin/faqs/:id', requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid FAQ ID.' });
      return;
    }
    const removed = deleteFaqItem(id);
    if (!removed) {
      res.status(404).json({ error: 'FAQ not found.' });
      return;
    }
    res.json({ deleted: true });
  });

  app.put('/api/admin/config', requireAdmin, (req, res) => {
    const body = (req.body ?? {}) as Partial<CollegeConfig>;
    const sanitizeStr = (v: unknown, max = 350): string | undefined =>
      typeof v === 'string' && v.trim().length > 0 ? v.trim().slice(0, max) : undefined;

    const patch: Partial<CollegeConfig> = {};
    const fields: Array<keyof Omit<CollegeConfig, 'similarityThreshold'>> = [
      'collegeName',
      'shortName',
      'location',
      'collegeCode',
      'vtuAffiliation',
      'timings',
      'contactPhone',
      'contactEmail',
      'websiteUrl',
      'vtuScheme',
      'vtuCircularNote',
    ];
    for (const field of fields) {
      const val = sanitizeStr(body[field]);
      if (val !== undefined) {
        patch[field] = val;
      }
    }
    if (typeof body.similarityThreshold === 'number') {
      patch.similarityThreshold = body.similarityThreshold;
    }

    const updated = updateCollegeConfig(patch);
    res.json(updated);
  });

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
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
