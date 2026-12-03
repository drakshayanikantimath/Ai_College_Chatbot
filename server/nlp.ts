import type {
  ChatResponsePayload,
  CollegeFullProfile,
  FaqItem,
  VtuAcademicRecord,
} from '../src/types.ts';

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
  'available', 'offered', 'provided', 'provide', 'offer', 'list', 'show',
]);

const SYNONYMS: Record<string, string> = {
  fees: 'fee',
  tuition: 'fee',
  cost: 'fee',
  amount: 'fee',
  charges: 'fee',
  timings: 'timing',
  hours: 'timing',
  time: 'timing',
  schedule: 'timing',
  branches: 'branch',
  streams: 'branch',
  courses: 'course',
  programs: 'course',
  programmes: 'course',
  subjects: 'subject',
  departments: 'department',
  depts: 'department',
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
  transportation: 'transport',
  scholarships: 'scholarship',
  backlogs: 'backlog',
  arrears: 'backlog',
  arrear: 'backlog',
  internals: 'internal',
  teachers: 'faculty',
  professors: 'faculty',
  lecturers: 'faculty',
  staff: 'faculty',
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
  placements: 'placement',
  recruiters: 'company',
  companies: 'company',
  internships: 'internship',
  facilities: 'facility',
  amenities: 'facility',
  phone: 'contact',
  number: 'contact',
  telephone: 'contact',
  site: 'website',
  url: 'website',
  portal: 'website',
  located: 'location',
  where: 'location',
  city: 'location',
  place: 'location',
  established: 'establishment',
  founded: 'establishment',
  started: 'establishment',
};

export function preprocessText(input: string): string[] {
  const cleaned = input
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) return [];

  return cleaned
    .split(' ')
    .filter((token) => token.length > 1 && !STOP_WORDS.has(token))
    .map((token) => SYNONYMS[token] ?? token);
}

function buildNgrams(tokens: string[]): string[] {
  const terms = [...tokens];
  for (let i = 0; i < tokens.length - 1; i++) {
    terms.push(`${tokens[i]}_${tokens[i + 1]}`);
  }
  return terms;
}

interface SearchableDocument {
  id: number;
  sourceTable: string;
  category: string;
  question: string;
  searchableText: string;
  answer: string;
  updatedAt: string;
  isFaq: boolean;
  priorityBoost?: number;
}

export function runMultiCollegeChatbot(
  rawQuery: string,
  data: {
    collegeProfile: CollegeFullProfile | null;
    vtuInfo: VtuAcademicRecord[];
    faqs: FaqItem[];
    similarityThreshold?: number;
  }
): ChatResponsePayload {
  const queryTokens = preprocessText(rawQuery);
  const queryTerms = buildNgrams(queryTokens);
  const threshold = data.similarityThreshold ?? 0.18;

  const college = data.collegeProfile?.college ?? null;

  if (queryTerms.length === 0) {
    return {
      answer: college
        ? `Please enter a specific question about ${college.name} (courses, departments, admissions, fees, facilities, faculty, placements) or VTU Belagavi academics.`
        : 'Please select a college or ask a specific question about VTU Belagavi academic regulations, CIE/SEE, SGPA/CGPA, attendance, or results.',
      collegeId: college?.id ?? null,
      collegeName: college?.name ?? null,
      matchedQuestion: null,
      matchedSource: null,
      category: null,
      similarity: 0,
      isFallback: true,
      lastUpdated: null,
      preprocessedTokens: queryTokens,
      suggestions: data.faqs.slice(0, 3).map((f) => ({ id: f.id, question: f.question, category: f.category })),
    };
  }

  const docs: SearchableDocument[] = [];

  if (data.collegeProfile && college) {
    const profile = data.collegeProfile;
    const contactRef = `Official Contact: ${college.contactNumber || 'See website'} | Website: ${college.website || 'vtu.ac.in'}${college.email ? ` | Email: ${college.email}` : ''}`;

    // 1. General College Profile (Colleges table)
    docs.push({
      id: college.id,
      sourceTable: 'Colleges',
      category: 'College Information',
      question: `${college.name} — Address, Contact, District, Website & Category`,
      searchableText: `${college.name} ${college.collegeCode} college profile address location district ${college.district} ${college.location} contact phone email website category ${college.category} establishment year`,
      answer: `${college.name}${college.collegeCode ? ` (Code: ${college.collegeCode})` : ''} is a ${college.category} institution under VTU Belagavi Regional Centre, located in ${college.location}, ${college.district} district. Address: ${college.address}.${college.establishmentYear ? ` Established: ${college.establishmentYear}.` : ''} ${contactRef}.`,
      updatedAt: college.updatedAt,
      isFaq: false,
      priorityBoost: 1.06,
    });

    // 2. Departments (strictly scoped to selected college_id)
    if (profile.departments.length > 0) {
      const deptSummary = profile.departments
        .map((d) => `${d.name} (${d.code})`)
        .join(', ');
      docs.push({
        id: college.id * 1000 + 1,
        sourceTable: 'Departments',
        category: 'Courses & Departments',
        question: `Departments available at ${college.name}`,
        searchableText: `department departments college branch engineering departments`,
        answer: `${college.name} lists ${profile.departments.length} verified departments: ${deptSummary}.`,
        updatedAt: profile.departments[0].updatedAt,
        isFaq: false,
        priorityBoost: 1.15,
      });

      for (const dept of profile.departments) {
        docs.push({
          id: dept.id,
          sourceTable: 'Departments',
          category: 'Courses & Departments',
          question: `${dept.name} (${dept.code}) at ${college.name}`,
          searchableText: `department ${dept.name} ${dept.code} ${dept.description}`,
          answer: `${dept.name} (${dept.code}) at ${college.name}: ${dept.description}`,
          updatedAt: dept.updatedAt,
          isFaq: false,
        });
      }
    } else {
      docs.push({
        id: college.id * 1000 + 1,
        sourceTable: 'Departments',
        category: 'Courses & Departments',
        question: `Departments at ${college.name}`,
        searchableText: `department departments college branch`,
        answer: `Department records for ${college.name} have not yet been published by its College Admin in this portal. Please check the official website (${college.website || 'vtu.ac.in'}) or contact ${college.contactNumber || 'the college office'}.`,
        updatedAt: college.updatedAt,
        isFaq: false,
        priorityBoost: 1.12,
      });
    }

    // 3. Courses (strictly scoped to selected college_id)
    if (profile.courses.length > 0) {
      const courseSummary = profile.courses
        .map(
          (c) =>
            `${c.courseName} (${c.degreeType}, ${c.duration}${c.intake && c.intake !== 'Verify with college' ? `, Intake: ${c.intake}` : ''})`
        )
        .join('; ');
      docs.push({
        id: college.id * 1000 + 2,
        sourceTable: 'Courses',
        category: 'Courses & Departments',
        question: `Courses & engineering branches available at ${college.name}`,
        searchableText: `course courses branch engineering degree program college`,
        answer: `Courses available at ${college.name}: ${courseSummary}.`,
        updatedAt: profile.courses[0].updatedAt,
        isFaq: false,
        priorityBoost: 1.18,
      });

      for (const course of profile.courses) {
        docs.push({
          id: course.id,
          sourceTable: 'Courses',
          category: 'Courses & Departments',
          question: `${course.courseName} at ${college.name}`,
          searchableText: `course branch ${course.courseName} ${course.branch} ${course.degreeType} duration intake syllabus scheme`,
          answer: `${course.courseName} at ${college.name} (${course.degreeType}) — Branch: ${course.branch} · Duration: ${course.duration} · Intake: ${course.intake} · Scheme/Syllabus: ${course.schemeSyllabus}.`,
          updatedAt: course.updatedAt,
          isFaq: false,
        });
      }
    } else {
      docs.push({
        id: college.id * 1000 + 2,
        sourceTable: 'Courses',
        category: 'Courses & Departments',
        question: `Courses at ${college.name}`,
        searchableText: `course courses branch engineering degree program college`,
        answer: `Verified course and intake listings for ${college.name} have not yet been published by its College Admin in this portal. Please verify available branches at ${college.website || 'vtu.ac.in'} or contact ${college.contactNumber || 'the college office'}.`,
        updatedAt: college.updatedAt,
        isFaq: false,
        priorityBoost: 1.12,
      });
    }

    // 4. Faculty
    if (profile.faculty.length > 0) {
      const facSummary = profile.faculty
        .map((f) => `${f.name} (${f.designation}, ${f.departmentName})`)
        .join('; ');
      docs.push({
        id: college.id * 1000 + 3,
        sourceTable: 'Faculty',
        category: 'College Information',
        question: `Faculty directory at ${college.name}`,
        searchableText: `faculty professor teacher hod staff directory college`,
        answer: `Published faculty at ${college.name}: ${facSummary}.`,
        updatedAt: profile.faculty[0].updatedAt,
        isFaq: false,
        priorityBoost: 1.1,
      });
      for (const f of profile.faculty) {
        docs.push({
          id: f.id,
          sourceTable: 'Faculty',
          category: 'College Information',
          question: `${f.name} — ${f.designation} (${f.departmentName})`,
          searchableText: `faculty professor teacher ${f.name} ${f.departmentName} ${f.designation} ${f.qualification}`,
          answer: `${f.name} is ${f.designation} in ${f.departmentName} at ${college.name} (${f.qualification})${f.email ? ` · Email: ${f.email}` : ''}.`,
          updatedAt: f.updatedAt,
          isFaq: false,
        });
      }
    } else {
      docs.push({
        id: college.id * 1000 + 3,
        sourceTable: 'Faculty',
        category: 'College Information',
        question: `Faculty information at ${college.name}`,
        searchableText: `faculty professor teacher hod staff directory college`,
        answer: `Faculty directory details for ${college.name} have not yet been published by its College Admin. Please visit ${college.website || 'the official website'} for verified department faculty lists.`,
        updatedAt: college.updatedAt,
        isFaq: false,
      });
    }

    // 5. Admissions
    if (profile.admissions.length > 0) {
      for (const adm of profile.admissions) {
        docs.push({
          id: adm.id,
          sourceTable: 'Admissions',
          category: 'Admissions',
          question: `Admission procedure, eligibility & documents at ${college.name}`,
          searchableText: `admission procedure eligibility document category academic calendar kcet comedk college`,
          answer: `Admissions at ${college.name}: Procedure: ${adm.procedureDetails} Eligibility: ${adm.eligibilityCriteria} Required Documents: ${adm.requiredDocuments} Categories: ${adm.admissionCategories}${adm.academicCalendar ? ` Academic Calendar: ${adm.academicCalendar}` : ''}`,
          updatedAt: adm.updatedAt,
          isFaq: false,
          priorityBoost: 1.15,
        });
      }
    }

    // 6. Fee Structure
    if (profile.fees.length > 0) {
      const feeSummary = profile.fees
        .map((f) => `${f.quotaCategory} (${f.courseOrProgram}): ${f.annualFee}`)
        .join(' | ');
      docs.push({
        id: college.id * 1000 + 4,
        sourceTable: 'Fee_Structure',
        category: 'Admissions',
        question: `Fee structure at ${college.name}`,
        searchableText: `fee structure tuition annual fees college quota kcet comedk management`,
        answer: `Fee Structure for ${college.name}: ${feeSummary}.`,
        updatedAt: profile.fees[0].updatedAt,
        isFaq: false,
        priorityBoost: 1.18,
      });
    } else {
      docs.push({
        id: college.id * 1000 + 4,
        sourceTable: 'Fee_Structure',
        category: 'Admissions',
        question: `Fee structure at ${college.name}`,
        searchableText: `fee structure tuition annual fees college quota kcet comedk management`,
        answer: `College-specific fee structure for ${college.name} has not yet been published by its College Admin in this portal. Refer to KEA/COMEDK fee notifications or contact ${college.name} (${contactRef}).`,
        updatedAt: college.updatedAt,
        isFaq: false,
        priorityBoost: 1.12,
      });
    }

    // 7. Facilities
    if (profile.facilities.length > 0) {
      const facList = profile.facilities
        .map((fac) => `${fac.facilityType} (${fac.title}): ${fac.details}`)
        .join(' | ');
      docs.push({
        id: college.id * 1000 + 5,
        sourceTable: 'Facilities',
        category: 'Facilities & Campus',
        question: `Campus facilities at ${college.name}`,
        searchableText: `facility facilities campus library lab hostel transport bus sports cafeteria college`,
        answer: `Facilities at ${college.name}: ${facList}.`,
        updatedAt: profile.facilities[0].updatedAt,
        isFaq: false,
        priorityBoost: 1.12,
      });
    } else {
      docs.push({
        id: college.id * 1000 + 5,
        sourceTable: 'Facilities',
        category: 'Facilities & Campus',
        question: `Campus facilities at ${college.name}`,
        searchableText: `facility facilities campus library lab hostel transport bus sports cafeteria college`,
        answer: `Campus facility details (library, labs, hostel, transport, sports, cafeteria) for ${college.name} have not yet been published by its College Admin. ${contactRef}.`,
        updatedAt: college.updatedAt,
        isFaq: false,
      });
    }

    // 8. Placements
    if (profile.placements.length > 0) {
      for (const pl of profile.placements) {
        docs.push({
          id: pl.id,
          sourceTable: 'Placements',
          category: 'Placements',
          question: `Placement statistics & training at ${college.name}`,
          searchableText: `placement placements statistics company recruiter training internship campus college`,
          answer: `Placements at ${college.name}: ${pl.placementSummary} Visiting Companies: ${pl.visitingCompanies}. Training Activities: ${pl.trainingActivities}. Internships: ${pl.internshipOpportunities}.`,
          updatedAt: pl.updatedAt,
          isFaq: false,
          priorityBoost: 1.15,
        });
      }
    } else {
      docs.push({
        id: college.id * 1000 + 6,
        sourceTable: 'Placements',
        category: 'Placements',
        question: `Placements at ${college.name}`,
        searchableText: `placement placements statistics company recruiter training internship campus college`,
        answer: `Verified placement statistics for ${college.name} have not yet been published by its College Admin in this portal. Please visit ${college.website || 'the official college website'} for official Training & Placement reports.`,
        updatedAt: college.updatedAt,
        isFaq: false,
      });
    }
  }

  // 9. University-wide VTU Academic Information
  for (const vtu of data.vtuInfo) {
    docs.push({
      id: vtu.id,
      sourceTable: 'VTU_Academic_Information',
      category: 'VTU Academics',
      question: vtu.topic,
      searchableText: `vtu belagavi ${vtu.topic} ${vtu.topic} ${vtu.schemeName} ${vtu.keywords}`,
      answer: `${vtu.details} (${vtu.schemeName} — ${vtu.circularReference})`,
      updatedAt: vtu.updatedAt,
      isFaq: false,
    });
  }

  // 10. Scoped FAQs (selected college's FAQs + global VTU FAQs where college_id IS NULL)
  for (const faq of data.faqs) {
    docs.push({
      id: faq.id,
      sourceTable: faq.collegeId ? 'College_FAQ' : 'VTU_Global_FAQ',
      category: faq.category,
      question: faq.question,
      searchableText: `${faq.question} ${faq.question} ${faq.keywords}`,
      answer: faq.answer,
      updatedAt: faq.updatedAt,
      isFaq: true,
      priorityBoost: faq.collegeId ? 1.15 : 1.0,
    });
  }

  const docTermLists = docs.map((d) => buildNgrams(preprocessText(d.searchableText)));

  const df = new Map<string, number>();
  for (const terms of docTermLists) {
    for (const t of new Set(terms)) {
      df.set(t, (df.get(t) ?? 0) + 1);
    }
  }

  const totalDocs = docTermLists.length;
  const idf = (term: string): number => Math.log((1 + totalDocs) / (1 + (df.get(term) ?? 0))) + 1;

  const vectorize = (terms: string[]): Map<string, number> => {
    const tf = new Map<string, number>();
    for (const t of terms) tf.set(t, (tf.get(t) ?? 0) + 1);
    const vec = new Map<string, number>();
    let normSq = 0;
    for (const [term, count] of tf.entries()) {
      const w = count * idf(term);
      vec.set(term, w);
      normSq += w * w;
    }
    const norm = Math.sqrt(normSq);
    if (norm > 0) {
      for (const [term, w] of vec.entries()) vec.set(term, w / norm);
    }
    return vec;
  };

  const queryVec = vectorize(queryTerms);

  const scored = docs.map((doc, idx) => {
    const docVec = vectorize(docTermLists[idx]);
    let dot = 0;
    for (const [term, qWeight] of queryVec.entries()) {
      const dWeight = docVec.get(term);
      if (dWeight !== undefined) dot += qWeight * dWeight;
    }
    const rawScore = Math.min(1, Math.max(0, dot));
    const weightedScore = rawScore * (doc.priorityBoost ?? 1);
    return { doc, rawScore, weightedScore };
  });

  scored.sort((a, b) => b.weightedScore - a.weightedScore);
  const best = scored[0];

  if (!best || best.rawScore < threshold) {
    const faqSuggestions = scored
      .filter((s) => s.doc.isFaq || s.doc.sourceTable === 'Courses' || s.doc.sourceTable === 'Departments')
      .slice(0, 3)
      .map((s) => ({ id: s.doc.id, question: s.doc.question, category: s.doc.category }));

    const contactFallback = college
      ? `For ${college.name}, please check ${college.website || 'the official website'} or contact ${college.contactNumber || 'the college office'}.`
      : 'Please select your college from the VTU Belagavi directory or check official circulars at vtu.ac.in.';

    return {
      answer: `I could not find an exact match in the verified database for that query. ${contactFallback}`,
      collegeId: college?.id ?? null,
      collegeName: college?.name ?? null,
      matchedQuestion: null,
      matchedSource: null,
      category: null,
      similarity: best ? Number(best.rawScore.toFixed(4)) : 0,
      isFallback: true,
      lastUpdated: null,
      preprocessedTokens: queryTokens,
      suggestions: faqSuggestions,
    };
  }

  const relatedFaqs = scored
    .slice(1)
    .filter((s) => s.doc.question !== best.doc.question && (s.doc.isFaq || s.doc.sourceTable === 'VTU_Academic_Information'))
    .slice(0, 3)
    .map((s) => ({ id: s.doc.id, question: s.doc.question, category: s.doc.category }));

  return {
    answer: best.doc.answer,
    collegeId: college?.id ?? null,
    collegeName: college?.name ?? null,
    matchedQuestion: best.doc.question,
    matchedSource: best.doc.sourceTable,
    category: best.doc.category,
    similarity: Number(best.rawScore.toFixed(4)),
    isFallback: false,
    lastUpdated: best.doc.updatedAt,
    preprocessedTokens: queryTokens,
    suggestions: relatedFaqs,
  };
}
