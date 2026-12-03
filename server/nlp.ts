import type { ChatResponsePayload, CollegeConfig, FaqItem } from '../src/types.ts';

// Domain-aware English stop words (keeps key academic terms like 'how', 'when', 'where' removed while preserving domain tokens)
const STOP_WORDS = new Set([
  'a', 'an', 'the', 'is', 'are', 'was', 'were', 'be', 'been', 'being',
  'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'shall', 'should',
  'may', 'might', 'must', 'can', 'could', 'i', 'me', 'my', 'myself', 'we',
  'our', 'ours', 'you', 'your', 'yours', 'he', 'him', 'his', 'she', 'her',
  'it', 'its', 'they', 'them', 'their', 'what', 'which', 'who', 'whom',
  'this', 'that', 'these', 'those', 'am', 'in', 'on', 'at', 'to', 'from',
  'by', 'for', 'with', 'about', 'against', 'between', 'into', 'through',
  'during', 'before', 'after', 'above', 'below', 'up', 'down', 'out', 'off',
  'over', 'under', 'again', 'further', 'then', 'once', 'here', 'there',
  'when', 'where', 'why', 'how', 'all', 'any', 'both', 'each', 'few',
  'more', 'most', 'other', 'some', 'such', 'no', 'nor', 'not', 'only',
  'own', 'same', 'so', 'than', 'too', 'very', 's', 't', 'just', 'don',
  'now', 'of', 'and', 'or', 'if', 'as', 'please', 'tell', 'know', 'give',
  'get', 'want', 'need', 'explain', 'details', 'information', 'info',
  'much', 'many', 'long', 'take', 'make', 'anyone', 'something', 'anything',
]);

// Light stem / synonym normalization for common student query phrasings
const SYNONYMS: Record<string, string> = {
  fees: 'fee',
  tuition: 'fee',
  cost: 'fee',
  timings: 'timing',
  hours: 'timing',
  time: 'timing',
  schedule: 'timing',
  branches: 'branch',
  courses: 'course',
  subjects: 'subject',
  exams: 'exam',
  examinations: 'exam',
  examination: 'exam',
  results: 'result',
  marks: 'mark',
  grades: 'grade',
  grading: 'grade',
  documents: 'document',
  certificates: 'certificate',
  labs: 'lab',
  laboratories: 'lab',
  laboratory: 'lab',
  libraries: 'library',
  hostels: 'hostel',
  buses: 'bus',
  scholarships: 'scholarship',
  backlogs: 'backlog',
  arrears: 'backlog',
  arrear: 'backlog',
  internals: 'internal',
  teachers: 'faculty',
  professors: 'faculty',
  admissions: 'admission',
  requirements: 'requirement',
  required: 'requirement',
  needed: 'requirement',
  eligibility: 'eligible',
  percentages: 'percentage',
  rules: 'rule',
  circulars: 'circular',
  calc: 'calculate',
  calculation: 'calculate',
  calculated: 'calculate',
  reval: 'revaluation',
  btech: 'be',
};

export function preprocessText(input: string): string[] {
  const cleaned = input
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) return [];

  const tokens = cleaned
    .split(' ')
    .filter((token) => token.length > 1 && !STOP_WORDS.has(token))
    .map((token) => SYNONYMS[token] ?? token);

  return tokens;
}

function buildNgrams(tokens: string[]): string[] {
  const terms = [...tokens];
  for (let i = 0; i < tokens.length - 1; i++) {
    terms.push(`${tokens[i]}_${tokens[i + 1]}`);
  }
  return terms;
}

export function interpolateAnswer(template: string, config: CollegeConfig): string {
  return template
    .replaceAll('{{collegeName}}', config.collegeName)
    .replaceAll('{{shortName}}', config.shortName)
    .replaceAll('{{location}}', config.location)
    .replaceAll('{{collegeCode}}', config.collegeCode)
    .replaceAll('{{vtuAffiliation}}', config.vtuAffiliation)
    .replaceAll('{{timings}}', config.timings)
    .replaceAll('{{contactPhone}}', config.contactPhone)
    .replaceAll('{{contactEmail}}', config.contactEmail)
    .replaceAll('{{websiteUrl}}', config.websiteUrl)
    .replaceAll('{{vtuScheme}}', config.vtuScheme)
    .replaceAll('{{vtuCircularNote}}', config.vtuCircularNote);
}

export function findBestAnswer(
  rawQuery: string,
  faqs: FaqItem[],
  config: CollegeConfig
): ChatResponsePayload {
  const queryTokens = preprocessText(rawQuery);
  const queryTerms = buildNgrams(queryTokens);

  if (queryTerms.length === 0 || faqs.length === 0) {
    return {
      answer: `I could not identify specific keywords in your question. Please ask about ${config.collegeName} admissions, courses, campus facilities, or VTU academics (attendance, CIE/SEE, SGPA/CGPA, results, revaluation).`,
      matchedQuestion: null,
      category: null,
      similarity: 0,
      isFallback: true,
      preprocessedTokens: queryTokens,
      suggestions: faqs.slice(0, 3).map((f) => ({ id: f.id, question: f.question, category: f.category })),
    };
  }

  // Build document term lists (question + keywords weighted slightly toward question)
  const docTermLists = faqs.map((faq) => {
    const qTokens = preprocessText(faq.question);
    const kTokens = preprocessText(faq.keywords);
    const combined = [...qTokens, ...qTokens, ...kTokens];
    return buildNgrams(combined);
  });

  // Document frequency across all FAQs + query vocabulary
  const df = new Map<string, number>();
  for (const terms of docTermLists) {
    const unique = new Set(terms);
    for (const t of unique) {
      df.set(t, (df.get(t) ?? 0) + 1);
    }
  }

  const totalDocs = docTermLists.length;
  const idf = (term: string): number => {
    const docFreq = df.get(term) ?? 0;
    return Math.log((1 + totalDocs) / (1 + docFreq)) + 1;
  };

  // Vectorize helper with L2 normalization
  const vectorize = (terms: string[]): Map<string, number> => {
    const tf = new Map<string, number>();
    for (const t of terms) {
      tf.set(t, (tf.get(t) ?? 0) + 1);
    }
    const vec = new Map<string, number>();
    let normSq = 0;
    for (const [term, count] of tf.entries()) {
      const weight = count * idf(term);
      vec.set(term, weight);
      normSq += weight * weight;
    }
    const norm = Math.sqrt(normSq);
    if (norm > 0) {
      for (const [term, val] of vec.entries()) {
        vec.set(term, val / norm);
      }
    }
    return vec;
  };

  const queryVec = vectorize(queryTerms);

  const scored = faqs.map((faq, idx) => {
    const docVec = vectorize(docTermLists[idx]);
    let dot = 0;
    for (const [term, qWeight] of queryVec.entries()) {
      const dWeight = docVec.get(term);
      if (dWeight !== undefined) {
        dot += qWeight * dWeight;
      }
    }
    return { faq, score: Math.min(1, Math.max(0, dot)) };
  });

  scored.sort((a, b) => b.score - a.score);

  const best = scored[0];
  const threshold = config.similarityThreshold ?? 0.2;

  if (!best || best.score < threshold) {
    const topSuggestions = scored.slice(0, 3).map((item) => ({
      id: item.faq.id,
      question: item.faq.question,
      category: item.faq.category,
    }));

    return {
      answer: `I am not fully certain about that query based on the current FAQ database. Please try rephrasing your question, choose a related topic below, or contact the ${config.collegeName} helpdesk at ${config.contactEmail} (${config.contactPhone}).`,
      matchedQuestion: null,
      category: null,
      similarity: best ? Number(best.score.toFixed(4)) : 0,
      isFallback: true,
      preprocessedTokens: queryTokens,
      suggestions: topSuggestions,
    };
  }

  // Pick 3 related suggestions (different from best match, preferring same category first)
  const related = scored
    .slice(1)
    .sort((a, b) => {
      const aSame = a.faq.category === best.faq.category ? 0.12 : 0;
      const bSame = b.faq.category === best.faq.category ? 0.12 : 0;
      return b.score + bSame - (a.score + aSame);
    })
    .slice(0, 3)
    .map((item) => ({
      id: item.faq.id,
      question: item.faq.question,
      category: item.faq.category,
    }));

  return {
    answer: interpolateAnswer(best.faq.answer, config),
    matchedQuestion: best.faq.question,
    category: best.faq.category,
    similarity: Number(best.score.toFixed(4)),
    isFallback: false,
    preprocessedTokens: queryTokens,
    suggestions: related,
  };
}
