import re
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
from database import get_connection

STOP_WORDS = {
    "a", "an", "the", "is", "are", "was", "were", "be", "been", "being",
    "have", "has", "had", "do", "does", "did", "will", "would", "shall", "should",
    "may", "might", "must", "can", "could", "i", "me", "my", "we", "our",
    "you", "your", "he", "she", "it", "they", "them", "what", "which", "who",
    "this", "that", "these", "those", "am", "in", "on", "at", "to", "from",
    "by", "for", "with", "about", "into", "through", "during", "before", "after",
    "when", "where", "why", "how", "all", "any", "both", "each", "more", "most",
    "other", "some", "no", "nor", "not", "only", "same", "so", "than", "too",
    "very", "of", "and", "or", "if", "as", "please", "tell", "know", "give",
    "get", "want", "need", "explain", "details", "information", "info",
    "much", "many", "long", "available", "offered", "list", "show",
}

SYNONYMS = {
    "fees": "fee", "tuition": "fee", "cost": "fee", "charges": "fee",
    "timings": "timing", "hours": "timing", "time": "timing", "schedule": "timing",
    "branches": "branch", "streams": "branch", "courses": "course", "programs": "course",
    "departments": "department", "depts": "department",
    "exams": "exam", "examinations": "exam", "examination": "exam",
    "results": "result", "marks": "mark", "grades": "grade", "grading": "grade",
    "documents": "document", "certificates": "certificate",
    "labs": "lab", "laboratories": "lab", "laboratory": "lab", "libraries": "library",
    "hostels": "hostel", "buses": "bus", "transportation": "transport",
    "backlogs": "backlog", "arrears": "backlog", "arrear": "backlog",
    "teachers": "faculty", "professors": "faculty", "lecturers": "faculty",
    "admissions": "admission", "requirements": "requirement", "required": "requirement", "needed": "requirement",
    "eligibility": "eligible", "percentages": "percentage", "rules": "rule",
    "placements": "placement", "companies": "company", "recruiters": "company",
    "internships": "internship", "facilities": "facility",
    "phone": "contact", "number": "contact", "site": "website",
}


def preprocess_text(text: str) -> str:
    cleaned = re.sub(r"[^a-z0-9\s]", " ", text.lower().replace("&", " and "))
    tokens = [
        SYNONYMS.get(tok, tok)
        for tok in cleaned.split()
        if len(tok) > 1 and tok not in STOP_WORDS
    ]
    return " ".join(tokens)


def build_scoped_corpus(college_id: int | None):
    conn = get_connection()
    cur = conn.cursor()
    docs = []
    college = None

    if college_id is not None:
        college = cur.execute("SELECT * FROM Colleges WHERE id = ?", (college_id,)).fetchone()

    if college is not None:
        cname = college["name"]
        contact_ref = f"Official Contact: {college['contact_number']} | Website: {college['website']}"
        docs.append({
            "source_table": "Colleges",
            "category": "College Information",
            "question": f"{cname} — Address, Contact, District & Website",
            "searchable": f"{cname} {college['college_code']} college profile address location district {college['district']} {college['location']} contact phone website category {college['category']}",
            "answer": f"{cname} is a {college['category']} institution under VTU Belagavi located in {college['location']}, {college['district']} district. Address: {college['address']}. {contact_ref}.",
            "updated_at": college["updated_at"],
            "boost": 1.06,
            "is_faq": False,
        })

        depts = cur.execute("SELECT * FROM Departments WHERE college_id = ? ORDER BY id ASC", (college_id,)).fetchall()
        if depts:
            dept_names = ", ".join(f"{d['name']} ({d['code']})" for d in depts)
            docs.append({
                "source_table": "Departments",
                "category": "Courses & Departments",
                "question": f"Departments available at {cname}",
                "searchable": "department departments college branch engineering",
                "answer": f"{cname} lists {len(depts)} verified departments: {dept_names}.",
                "updated_at": depts[0]["updated_at"],
                "boost": 1.15,
                "is_faq": False,
            })
        else:
            docs.append({
                "source_table": "Departments",
                "category": "Courses & Departments",
                "question": f"Departments at {cname}",
                "searchable": "department departments college branch",
                "answer": f"Department records for {cname} have not yet been published by its College Admin. {contact_ref}.",
                "updated_at": college["updated_at"],
                "boost": 1.12,
                "is_faq": False,
            })

        courses = cur.execute("SELECT * FROM Courses WHERE college_id = ? ORDER BY id ASC", (college_id,)).fetchall()
        if courses:
            c_summary = "; ".join(f"{c['course_name']} ({c['degree_type']}, {c['duration']})" for c in courses)
            docs.append({
                "source_table": "Courses",
                "category": "Courses & Departments",
                "question": f"Courses available at {cname}",
                "searchable": "course courses branch engineering degree program college",
                "answer": f"Courses available at {cname}: {c_summary}.",
                "updated_at": courses[0]["updated_at"],
                "boost": 1.18,
                "is_faq": False,
            })
        else:
            docs.append({
                "source_table": "Courses",
                "category": "Courses & Departments",
                "question": f"Courses at {cname}",
                "searchable": "course courses branch engineering degree program college",
                "answer": f"Verified course listings for {cname} have not yet been published by its College Admin. {contact_ref}.",
                "updated_at": college["updated_at"],
                "boost": 1.12,
                "is_faq": False,
            })

        faculty = cur.execute("SELECT * FROM Faculty WHERE college_id = ? ORDER BY id ASC", (college_id,)).fetchall()
        if faculty:
            f_summary = "; ".join(f"{f['name']} ({f['designation']}, {f['department_name']})" for f in faculty)
            docs.append({
                "source_table": "Faculty",
                "category": "College Information",
                "question": f"Faculty at {cname}",
                "searchable": "faculty professor teacher hod staff directory college",
                "answer": f"Published faculty at {cname}: {f_summary}.",
                "updated_at": faculty[0]["updated_at"],
                "boost": 1.1,
                "is_faq": False,
            })
        else:
            docs.append({
                "source_table": "Faculty",
                "category": "College Information",
                "question": f"Faculty at {cname}",
                "searchable": "faculty professor teacher hod staff directory college",
                "answer": f"Faculty directory details for {cname} have not yet been published by its College Admin. {contact_ref}.",
                "updated_at": college["updated_at"],
                "boost": 1.0,
                "is_faq": False,
            })

        admissions = cur.execute("SELECT * FROM Admissions WHERE college_id = ?", (college_id,)).fetchall()
        for adm in admissions:
            docs.append({
                "source_table": "Admissions",
                "category": "Admissions",
                "question": f"Admissions at {cname}",
                "searchable": "admission procedure eligibility document category academic calendar",
                "answer": f"Admissions at {cname}: {adm['procedure_details']} Eligibility: {adm['eligibility_criteria']} Documents: {adm['required_documents']}",
                "updated_at": adm["updated_at"],
                "boost": 1.15,
                "is_faq": False,
            })

        fees = cur.execute("SELECT * FROM Fee_Structure WHERE college_id = ?", (college_id,)).fetchall()
        if fees:
            fee_str = " | ".join(f"{f['quota_category']} ({f['course_or_program']}): {f['annual_fee']}" for f in fees)
            docs.append({
                "source_table": "Fee_Structure",
                "category": "Admissions",
                "question": f"Fee structure at {cname}",
                "searchable": "fee structure tuition annual fees college quota kcet comedk",
                "answer": f"Fee Structure for {cname}: {fee_str}.",
                "updated_at": fees[0]["updated_at"],
                "boost": 1.18,
                "is_faq": False,
            })
        else:
            docs.append({
                "source_table": "Fee_Structure",
                "category": "Admissions",
                "question": f"Fee structure at {cname}",
                "searchable": "fee structure tuition annual fees college quota kcet comedk",
                "answer": f"College-specific fee structure for {cname} has not yet been published by its College Admin. {contact_ref}.",
                "updated_at": college["updated_at"],
                "boost": 1.12,
                "is_faq": False,
            })

        facilities = cur.execute("SELECT * FROM Facilities WHERE college_id = ?", (college_id,)).fetchall()
        if facilities:
            fac_str = " | ".join(f"{f['facility_type']} ({f['title']}): {f['details']}" for f in facilities)
            docs.append({
                "source_table": "Facilities",
                "category": "Facilities & Campus",
                "question": f"Campus facilities at {cname}",
                "searchable": "facility facilities library lab hostel transport bus sports cafeteria college",
                "answer": f"Facilities at {cname}: {fac_str}.",
                "updated_at": facilities[0]["updated_at"],
                "boost": 1.12,
                "is_faq": False,
            })

        placements = cur.execute("SELECT * FROM Placements WHERE college_id = ?", (college_id,)).fetchall()
        if placements:
            pl = placements[0]
            docs.append({
                "source_table": "Placements",
                "category": "Placements",
                "question": f"Placements at {cname}",
                "searchable": "placement placements statistics company recruiter training internship college",
                "answer": f"Placements at {cname}: {pl['placement_summary']} Companies: {pl['visiting_companies']} Training: {pl['training_activities']}",
                "updated_at": pl["updated_at"],
                "boost": 1.15,
                "is_faq": False,
            })

    for vtu in cur.execute("SELECT * FROM VTU_Academic_Information").fetchall():
        docs.append({
            "source_table": "VTU_Academic_Information",
            "category": "VTU Academics",
            "question": vtu["topic"],
            "searchable": f"vtu belagavi {vtu['topic']} {vtu['scheme_name']} {vtu['keywords']}",
            "answer": f"{vtu['details']} ({vtu['scheme_name']} — {vtu['circular_reference']})",
            "updated_at": vtu["updated_at"],
            "boost": 1.0,
            "is_faq": False,
        })

    faq_rows = (
        cur.execute("SELECT * FROM FAQ WHERE college_id = ? OR college_id IS NULL", (college_id,)).fetchall()
        if college_id is not None
        else cur.execute("SELECT * FROM FAQ WHERE college_id IS NULL").fetchall()
    )
    for faq in faq_rows:
        docs.append({
            "source_table": "College_FAQ" if faq["college_id"] else "VTU_Global_FAQ",
            "category": faq["category"],
            "question": faq["question"],
            "searchable": f"{faq['question']} {faq['keywords']}",
            "answer": faq["answer"],
            "updated_at": faq["updated_at"],
            "boost": 1.15 if faq["college_id"] else 1.0,
            "is_faq": True,
        })

    conn.close()
    return docs, college


def find_best_answer(user_query: str, college_id: int | None = None, threshold: float = 0.18) -> dict:
    cleaned_query = preprocess_text(user_query)
    docs, college = build_scoped_corpus(college_id)

    if not cleaned_query or not docs:
        return {
            "answer": "Please enter a valid question about your selected VTU college or VTU academic rules.",
            "college_name": college["name"] if college else None,
            "matched_question": None,
            "matched_source": None,
            "category": None,
            "similarity": 0.0,
            "is_fallback": True,
            "last_updated": None,
            "suggestions": [d["question"] for d in docs if d["is_faq"]][:3],
        }

    corpus = [preprocess_text(d["searchable"]) for d in docs]
    vectorizer = TfidfVectorizer(ngram_range=(1, 2))
    tfidf_matrix = vectorizer.fit_transform(corpus + [cleaned_query])
    scores = cosine_similarity(tfidf_matrix[-1], tfidf_matrix[:-1]).flatten()

    ranked = sorted(
        [(float(scores[i]), float(scores[i]) * docs[i]["boost"], docs[i]) for i in range(len(docs))],
        key=lambda x: x[1],
        reverse=True,
    )
    best_raw, _, best_doc = ranked[0]

    if best_raw < threshold:
        fallback_ref = (
            f"For {college['name']}, check {college['website']} or call {college['contact_number']}."
            if college
            else "Select a college from the directory or verify circulars at vtu.ac.in."
        )
        return {
            "answer": f"I could not find an exact match in the verified database. {fallback_ref}",
            "college_name": college["name"] if college else None,
            "matched_question": None,
            "matched_source": None,
            "category": None,
            "similarity": round(best_raw, 4),
            "is_fallback": True,
            "last_updated": None,
            "suggestions": [r[2]["question"] for r in ranked if r[2]["is_faq"]][:3],
        }

    return {
        "answer": best_doc["answer"],
        "college_name": college["name"] if college else None,
        "matched_question": best_doc["question"],
        "matched_source": best_doc["source_table"],
        "category": best_doc["category"],
        "similarity": round(best_raw, 4),
        "is_fallback": False,
        "last_updated": best_doc["updated_at"],
        "suggestions": [r[2]["question"] for r in ranked[1:] if r[2]["question"] != best_doc["question"]][:3],
    }
