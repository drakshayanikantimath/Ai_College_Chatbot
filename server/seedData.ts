import type { CollegeConfig, FaqItem } from '../src/types.ts';

export const DEFAULT_COLLEGE_CONFIG: CollegeConfig = {
  collegeName: 'Sahyadri Institute of Engineering & Technology',
  shortName: 'SIET',
  location: 'Bengaluru, Karnataka',
  collegeCode: '1SI (Configurable in Admin)',
  vtuAffiliation: 'Affiliated to Visvesvaraya Technological University (VTU), Belagavi · Approved by AICTE, New Delhi',
  timings: 'Monday – Friday: 8:30 AM to 4:30 PM · Saturday: 8:30 AM to 1:00 PM',
  contactPhone: '+91 80 2345 6789',
  contactEmail: 'admissions@siet-vtu.edu.in',
  websiteUrl: 'https://www.siet-vtu.edu.in',
  vtuScheme: 'VTU 2022 CBCS Scheme (configurable for 2018 / 2021 / 2022 / latest scheme)',
  vtuCircularNote:
    'VTU academic rules depend on your admission batch, scheme, and official VTU Belagavi circulars. Please verify latest notifications at vtu.ac.in or the college Exam Section.',
  similarityThreshold: 0.2,
};

export const INITIAL_FAQS: Omit<FaqItem, 'id' | 'updatedAt'>[] = [
  // 1. College Information (8)
  {
    category: 'College Information',
    question: 'What is the name and location of the college?',
    keywords: 'college name address where located campus city karnataka belagavi affiliation',
    answer:
      '{{collegeName}} ({{shortName}}) is located in {{location}}. {{vtuAffiliation}}. You can update the institution name, code, and address anytime from the Admin Dashboard.',
  },
  {
    category: 'College Information',
    question: 'Is the college affiliated with VTU Belagavi and approved by AICTE?',
    keywords: 'vtu belagavi affiliation aicte approval university recognition autonomous',
    answer:
      'Yes. {{collegeName}} is {{vtuAffiliation}} (College Code: {{collegeCode}}). Degree certificates and semester examinations are governed by VTU Belagavi regulations.',
  },
  {
    category: 'College Information',
    question: 'What are the college working hours and office timings?',
    keywords: 'college timings working hours open close office saturday schedule',
    answer:
      'Regular college and administrative office timings are {{timings}}. The Central Library and reading room remain open on extended hours during VTU examination weeks.',
  },
  {
    category: 'College Information',
    question: 'How can I contact the college admission office or helpdesk?',
    keywords: 'contact number phone email address website helpdesk office reach',
    answer:
      'You can reach the {{collegeName}} enquiry desk by phone at {{contactPhone}}, by email at {{contactEmail}}, or via {{websiteUrl}} during working hours ({{timings}}).',
  },
  {
    category: 'College Information',
    question: 'What is the college code for KCET and COMEDK counselling?',
    keywords: 'college code kcet cet comedk counselling option entry code',
    answer:
      'The configured institution code for {{collegeName}} is {{collegeCode}}. Applicants should verify the latest KEA KCET / COMEDK seat matrix brochure before locking option entries.',
  },
  {
    category: 'College Information',
    question: 'Does the college have qualified faculty and mentoring support?',
    keywords: 'faculty teachers professors phd hod proctor mentor student ratio',
    answer:
      'Each engineering department at {{collegeName}} is led by experienced Professors and Associate Professors with Ph.D. and M.Tech qualifications. Every student is assigned a faculty mentor (proctor) for academic tracking and parent updates.',
  },
  {
    category: 'College Information',
    question: 'How are placements and training organized in the college?',
    keywords: 'placement training cell companies internship salary package campus drive',
    answer:
      'The Training & Placement Cell conducts aptitude training, coding bootcamps, soft-skills workshops, and campus recruitment drives starting from the 5th semester, partnering with IT, core engineering, and R&D recruiters.',
  },
  {
    category: 'College Information',
    question: 'Are anti-ragging and student grievance committees active on campus?',
    keywords: 'anti ragging grievance cell safety discipline student welfare committee',
    answer:
      'Yes. In compliance with AICTE and VTU directives, {{collegeName}} maintains a zero-tolerance Anti-Ragging Squad, Internal Complaints Committee (ICC), and Student Grievance Redressal Portal.',
  },

  // 2. Courses & Departments (7)
  {
    category: 'Courses & Departments',
    question: 'What undergraduate BE courses and branches are offered?',
    keywords: 'courses offered branches ug engineering be btech cse ise ece mech civil ai ml',
    answer:
      '{{collegeName}} offers 4-year B.E. programs under VTU in Computer Science & Engineering (CSE), Artificial Intelligence & Machine Learning (AI & ML), Information Science & Engineering (ISE), Electronics & Communication Engineering (ECE), Mechanical Engineering, and Civil Engineering.',
  },
  {
    category: 'Courses & Departments',
    question: 'Does the college offer postgraduate M.Tech, MBA, or MCA programs?',
    keywords: 'pg postgraduate mtech mba mca courses masters phd research center',
    answer:
      'Postgraduate offerings include M.Tech specializations in Computer Science & VLSI, along with MBA / MCA programs and VTU-recognized Ph.D. research centers in select departments. Contact {{contactEmail}} for current intake availability.',
  },
  {
    category: 'Courses & Departments',
    question: 'What is the duration of the VTU Bachelor of Engineering (B.E.) degree?',
    keywords: 'course duration years semesters 4 years 8 semesters lateral entry 3 years',
    answer:
      'The regular B.E. program spans 4 academic years (8 semesters) under VTU guidelines. Diploma lateral-entry students join directly in the 3rd semester (2nd year) and complete the program in 3 years (6 semesters).',
  },
  {
    category: 'Courses & Departments',
    question: 'What is covered in the Computer Science and Engineering (CSE) department?',
    keywords: 'cse computer science department labs subjects coding software',
    answer:
      'The CSE department focuses on Data Structures, Algorithms, Operating Systems, DBMS, Computer Networks, Cloud Computing, Machine Learning, and Full-Stack Development, supported by dedicated high-performance computing labs.',
  },
  {
    category: 'Courses & Departments',
    question: 'What facilities are available in the Electronics and Communication (ECE) department?',
    keywords: 'ece electronics communication vlsi embedded systems iot labs',
    answer:
      'The ECE department features Analog & Digital Electronics labs, Microcontroller & Embedded Systems labs, VLSI Design tools, Signal Processing suites, and IoT prototyping workstations.',
  },
  {
    category: 'Courses & Departments',
    question: 'Are minor degree or honours tracks available under VTU?',
    keywords: 'honours minor degree specialization credits vtu extra credits',
    answer:
      'Under recent VTU CBCS schemes, eligible students with strong CGPA standing can opt for B.E. Honours or Minor Degree tracks by earning prescribed additional credits through NPTEL/SWAYAM or university-approved electives. Confirm current availability with your HOD.',
  },
  {
    category: 'Courses & Departments',
    question: 'Is an internship or mini-project mandatory for VTU engineering students?',
    keywords: 'internship mini project major project final year credits training',
    answer:
      'Yes. VTU curricula include mandatory Societal/Innovation Internships, Mini-Projects, and a Final-Year Major Project / Research Internship with structured CIE and SEE evaluations.',
  },

  // 3. Admissions (8)
  {
    category: 'Admissions',
    question: 'What is the admission procedure for B.E. engineering courses?',
    keywords: 'admission process procedure how to apply kcet comedk management quota',
    answer:
      'Admissions to B.E. programs at {{collegeName}} take place through three channels: (1) Karnataka CET (KEA KCET), (2) COMEDK UGET counselling, and (3) Management Quota merit seats. After seat allotment, students complete document verification and fee payment at the Admission Cell.',
  },
  {
    category: 'Admissions',
    question: 'What is the eligibility criteria for 1st year B.E. admission?',
    keywords: 'eligibility criteria marks percentage puc 12th physics chemistry maths pcm',
    answer:
      'Candidates must have passed 10+2 / 2nd PUC with Physics and Mathematics as compulsory subjects along with Chemistry / Biotechnology / Biology / Electronics / Computer Science, securing at least 45% aggregate marks (40% for reserved categories of Karnataka as per KEA/VTU norms).',
  },
  {
    category: 'Admissions',
    question: 'What is the eligibility for Lateral Entry (Diploma to 2nd year B.E.)?',
    keywords: 'lateral entry diploma dcet 3rd semester eligibility admission',
    answer:
      'Diploma holders must pass a 3-year engineering diploma examination with at least 45% aggregate marks (40% for reserved categories) and qualify through the Karnataka DCET rank allotment process.',
  },
  {
    category: 'Admissions',
    question: 'What documents are required at the time of admission?',
    keywords: 'required documents certificates marks card tc transfer migration aadhaar photos',
    answer:
      'Keep original and 3 photocopy sets of: 10th & 12th/PUC marks cards, KCET/COMEDK allotment order & rank card, Transfer Certificate (TC), Study & Conduct Certificate, Migration Certificate (non-Karnataka/CBSE/ICSE), Caste/Income certificate (if applicable), Aadhaar card, and passport-size photographs.',
  },
  {
    category: 'Admissions',
    question: 'What is the tuition fee structure for KCET, COMEDK, and Management seats?',
    keywords: 'fee structure tuition fees annual cost kcet comedk management payment',
    answer:
      'Government-quota (KCET) and COMEDK tuition fees follow the official fee structure notified by KEA/COMEDK for the academic year, plus applicable VTU registration and university examination fees. Management quota fees vary by branch—please contact {{contactPhone}} or {{contactEmail}} for the current fee schedule.',
  },
  {
    category: 'Admissions',
    question: 'Are scholarships or education loan documents provided by the college?',
    keywords: 'scholarship ssp nsp fee concession education loan bonafide',
    answer:
      'Yes. {{collegeName}} facilitates State Scholarship Portal (SSP), National Scholarship Portal (NSP), AICTE Pragati/Saksham schemes, and issues bonafide & fee-structure letters for bank education loans.',
  },
  {
    category: 'Admissions',
    question: 'When do admissions usually start for the new academic year?',
    keywords: 'admission dates deadline when start application open counselling',
    answer:
      'Management enquiry and pre-registration typically open after 2nd PUC / Class 12 board results (April–May), while KCET and COMEDK seat allotments run according to KEA and COMEDK counselling schedules.',
  },
  {
    category: 'Admissions',
    question: 'Can students from outside Karnataka apply for admission?',
    keywords: 'non karnataka other state students comedk management eligibility',
    answer:
      'Yes. Students from outside Karnataka can apply through COMEDK UGET or Management Quota seats, provided they meet the minimum PCM eligibility criteria and submit a valid Migration Certificate.',
  },

  // 4. Facilities & Campus (7)
  {
    category: 'Facilities & Campus',
    question: 'What library and digital learning resources are available?',
    keywords: 'library books journals ieee e-library digital reading room timing',
    answer:
      'The Central Library houses engineering textbooks, reference volumes, print journals, previous VTU question paper archives, and digital access to IEEE/Springer/DELNET e-resources along with a quiet reading hall and high-speed Wi-Fi.',
  },
  {
    category: 'Facilities & Campus',
    question: 'What laboratory and computer facilities does the college provide?',
    keywords: 'laboratory labs computer center internet wifi hardware workshop equipment',
    answer:
      'All departments maintain dedicated VTU-compliant laboratories, including modern Intel/GPU computing centers, licensed CAD/simulation software, electronics & VLSI benches, and campus-wide fiber-backed Wi-Fi.',
  },
  {
    category: 'Facilities & Campus',
    question: 'Are hostel facilities available for boys and girls?',
    keywords: 'hostel accommodation boys girls mess rooms food wifi security',
    answer:
      'Separate on-campus / nearby supervised hostels for boys and girls are available with furnished shared rooms, hygienic vegetarian/non-vegetarian mess dining, 24x7 security, backup power, and study halls.',
  },
  {
    category: 'Facilities & Campus',
    question: 'Does the college provide bus or transport facilities?',
    keywords: 'bus transport shuttle routes pickup drop connectivity',
    answer:
      'Yes, the college operates a fleet of buses covering major routes across {{location}} and nearby transit hubs, with fixed morning pickup and evening drop schedules.',
  },
  {
    category: 'Facilities & Campus',
    question: 'Is there a canteen, medical room, and sports facility on campus?',
    keywords: 'canteen cafeteria food medical first aid sports gym playground',
    answer:
      'The campus includes a hygienic multi-cuisine canteen, a first-aid medical clinic with tie-ups to nearby hospitals, an indoor games arena, and outdoor courts for cricket, basketball, volleyball, and athletics.',
  },
  {
    category: 'Facilities & Campus',
    question: 'Are there technical clubs, hackathons, or NSS/NCC units?',
    keywords: 'clubs hackathon coding club ieee nss ncc cultural fest extra curricular',
    answer:
      'Students actively participate in IEEE/ACM student chapters, coding & robotics clubs, annual technical hackathons, cultural fests, and NSS social outreach programs.',
  },
  {
    category: 'Facilities & Campus',
    question: 'Is campus parking and barrier-free accessibility available?',
    keywords: 'parking two wheeler car ramp lift wheelchair accessibility campus',
    answer:
      'Designated student and visitor parking zones are provided at the campus entrance, and academic blocks are equipped with elevators and ramps for barrier-free access.',
  },

  // 5. VTU Academics (9)
  {
    category: 'VTU Academics',
    question: 'What is the minimum attendance requirement in VTU?',
    keywords: 'attendance percentage minimum 85 75 shortage medical condonation exam eligibility',
    answer:
      'Under VTU regulations ({{vtuScheme}}), students are generally expected to maintain at least 85% attendance in each subject, with a condonation window (typically down to 75%) granted only by the University on valid medical or official grounds. {{vtuCircularNote}}',
  },
  {
    category: 'VTU Academics',
    question: 'What are CIE and SEE in VTU?',
    keywords: 'cie see continuous internal evaluation semester end examination meaning',
    answer:
      'In VTU, CIE stands for Continuous Internal Evaluation (internal tests, assignments, quizzes, and lab records conducted by the college), while SEE stands for Semester End Examination (the final university exam conducted by VTU Belagavi).',
  },
  {
    category: 'VTU Academics',
    question: 'How are internal assessment (CIE) and SEE marks split in VTU?',
    keywords: 'internal marks distribution 50 50 40 60 cie see weightage tests assignments',
    answer:
      'Under the VTU 2021/2022 CBCS schemes, courses typically follow a 50 marks CIE + 50 marks SEE pattern (scaled/evaluated out of 100), whereas older 2018 schemes used 40 CIE + 60 SEE. {{vtuCircularNote}}',
  },
  {
    category: 'VTU Academics',
    question: 'What is the passing criteria for VTU theory and lab subjects?',
    keywords: 'passing marks criteria minimum cie see aggregate 35 40 fail pass',
    answer:
      'VTU passing criteria require meeting both the minimum CIE threshold, minimum SEE score (commonly 35% of max SEE marks in 2022 scheme), and combined aggregate (typically 40% total, i.e., 40/100). Exact minimums vary by scheme and course type. {{vtuCircularNote}}',
  },
  {
    category: 'VTU Academics',
    question: 'How does the VTU grading system and letter grades work?',
    keywords: 'grading system letter grade o s a b c d e f grade points 10 point scale',
    answer:
      'VTU follows a 10-point Relative/Absolute Credit-Based Grading System with letter grades (such as O/S, A+, A, B+, B, C, P, and F for Fail) mapped to grade points from 10 down to 0 based on total marks scored.',
  },
  {
    category: 'VTU Academics',
    question: 'How are SGPA and CGPA calculated in VTU?',
    keywords: 'sgpa cgpa formula calculation credits grade points percentage conversion',
    answer:
      'SGPA (Semester Grade Point Average) = Sum(Course Credits × Grade Points Earned) / Total Semester Credits. CGPA (Cumulative Grade Point Average) is the credit-weighted average across all semesters completed. Check the official VTU circular for the exact percentage conversion formula applicable to your scheme.',
  },
  {
    category: 'VTU Academics',
    question: 'How can I convert VTU CGPA to percentage?',
    keywords: 'convert cgpa to percentage formula vtu certificate',
    answer:
      'For VTU 2018/2021/2022 schemes, VTU has notified specific CGPA-to-Percentage formulas (such as Percentage = CGPA × 10 in newer circulars, compared to (CGPA - 0.75) × 10 in older schemes). Always verify the exact conversion circular issued for your admission year on vtu.ac.in.',
  },
  {
    category: 'VTU Academics',
    question: 'Where can I check the VTU academic calendar, scheme, and syllabus?',
    keywords: 'academic calendar scheme syllabus curriculum pdf download vtu website',
    answer:
      'Official VTU academic calendars, scheme timetables, and subject-wise syllabi (currently {{vtuScheme}}) are published on the official VTU portal (vtu.ac.in) and shared on the {{collegeName}} student notice board and department portals.',
  },
  {
    category: 'VTU Academics',
    question: 'What are VTU credit requirements and vertical progression (year back) rules?',
    keywords: 'year back vertical progression credits fail limit carry forward next year',
    answer:
      'VTU vertical progression rules define the maximum number of backlog subjects or minimum earned credits needed to move from 1st/2nd/3rd year to higher years. Because VTU periodically updates progression relaxations and credit limits via circulars, verify your batch rules with the Exam Section.',
  },

  // 6. Examinations & Results (9)
  {
    category: 'Examinations & Results',
    question: 'How can students check VTU semester exam results?',
    keywords: 'vtu results check online usn portal results.vtu.ac.in marks',
    answer:
      'VTU publishes semester results online at results.vtu.ac.in. Students enter their 10-character USN (University Seat Number) and captcha to view subject-wise CIE, SEE, total marks, and pass/fail status.',
  },
  {
    category: 'Examinations & Results',
    question: 'What is the process for VTU revaluation and photocopy of answer scripts?',
    keywords: 'revaluation photocopy challenge valuation marks increase apply fee',
    answer:
      'After VTU declares results, students can apply through the college Exam Section or VTU student portal within the notified window for (1) Photocopy of answer scripts and (2) Revaluation of theory papers by paying the prescribed per-subject fee.',
  },
  {
    category: 'Examinations & Results',
    question: 'How do backlog or arrear examinations work in VTU?',
    keywords: 'backlog supplementary arrear exam fail repeat subject odd even semester',
    answer:
      'If a student scores F (Fail) or is absent in SEE, they can register to reappear for the backlog exam during subsequent VTU semester examinations (or special/summer supplementary exams when announced by VTU), while retaining valid CIE marks.',
  },
  {
    category: 'Examinations & Results',
    question: 'What happens if a student fails in CIE (internal marks)?',
    keywords: 'fail in cie low internal marks not eligible nssr re-register',
    answer:
      'If a student fails to secure the minimum required CIE marks in a subject, they become ineligible to write the SEE for that subject (marked NSSR/NE) and must re-register/attend classes in a subsequent semester as per VTU norms. {{vtuCircularNote}}',
  },
  {
    category: 'Examinations & Results',
    question: 'How do I apply for VTU exam forms and download the hall ticket?',
    keywords: 'exam application form fee hall ticket admit card usn',
    answer:
      'Exam registration is completed through the college Exam Section / VTU pre-exam portal before the notified deadline. Once attendance and fee clearance are verified, hall tickets are issued by the department prior to SEE.',
  },
  {
    category: 'Examinations & Results',
    question: 'What is the maximum duration allowed to complete a VTU B.E. degree?',
    keywords: 'maximum duration years 8 years n+2 n+4 completion limit',
    answer:
      'VTU stipulates a maximum permissible duration (typically 8 years for regular 4-year B.E. students and 6 years for lateral-entry students, subject to VTU extension circulars) to clear all degree credits.',
  },
  {
    category: 'Examinations & Results',
    question: 'How can students obtain Provisional Degree Certificate (PDC) and Transcripts?',
    keywords: 'pdc provisional degree certificate convocation transcripts marks card',
    answer:
      'After passing all 8 semesters, students apply online through the VTU Student Services portal (for PDC, Official Transcripts, and Convocation Degree Certificate) with college attestation where required.',
  },
  {
    category: 'Examinations & Results',
    question: 'What is the VTU First Class with Distinction (FCD) and First Class criteria?',
    keywords: 'fcd first class distinction second class percentage degree classification',
    answer:
      'Under VTU norms, students clearing courses without backlog penalties (depending on scheme rules) with 70% or above aggregate in qualifying semesters earn First Class with Distinction (FCD), 60%–69.99% earn First Class, and below 60% earn Second Class. {{vtuCircularNote}}',
  },
  {
    category: 'Examinations & Results',
    question: 'Who should I contact for USN corrections or marks card discrepancies?',
    keywords: 'usn correction name spelling mistake marks card duplicate exam section',
    answer:
      'For name spelling corrections, USN issues, withheld results, or duplicate marks cards, submit a written request with supporting documents at the {{collegeName}} Exam Section, which forwards verified applications to VTU Regional Office / Belagavi.',
  },
];
