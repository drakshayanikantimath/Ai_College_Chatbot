import re
from typing import Dict, List, Tuple
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

# Try NLTK stopwords if downloaded; fall back cleanly to built-in academic-safe stop-word list
try:
    from nltk.corpus import stopwords
    STOP_WORDS = set(stopwords.words("english"))
except Exception:
    STOP_WORDS = {
        "a", "an", "the", "is", "are", "was", "were", "be", "been", "being",
        "have", "has", "had", "do", "does", "did", "will", "would", "shall",
        "should", "may", "might", "must", "can", "could", "i", "me", "my",
        "we", "our", "you", "your", "he", "him", "his", "she", "her", "it",
        "its", "they", "them", "their", "what", "which", "who", "whom", "this",
        "that", "these", "those", "am", "in", "on", "at", "to", "from", "by",
        "for", "with", "about", "into", "through", "during", "before", "after",
        "above", "below", "up", "down", "out", "off", "over", "under", "here",
        "there", "when", "where", "why", "how", "all", "any", "both", "each",
        "more", "most", "other", "some", "no", "nor", "not", "only", "same",
        "so", "than", "too", "very", "just", "of", "and", "or", "if", "as",
        "please", "tell", "know", "give", "get", "want", "need", "explain",
        "much", "many", "long", "take", "make", "anyone", "something", "anything",
    }

SYNONYMS = {
    "fees": "fee",
    "tuition": "fee",
    "cost": "fee",
    "timings": "timing",
    "hours": "timing",
    "courses": "course",
    "branches": "branch",
    "exams": "exam",
    "examinations": "exam",
    "results": "result",
    "marks": "mark",
    "documents": "document",
    "certificates": "certificate",
    "labs": "lab",
    "laboratories": "lab",
    "backlogs": "backlog",
    "arrears": "backlog",
    "required": "requirement",
    "needed": "requirement",
    "requirements": "requirement",
    "btech": "be",
}


def preprocess_text(text: str) -> str:
    """Lowercase conversion, punctuation removal, tokenization, and stop-word removal."""
    text = text.lower().replace("&", " and ")
    text = re.sub(r"[^a-z0-9\s]", " ", text)
    tokens = text.split()
    filtered = [
        SYNONYMS.get(tok, tok)
        for tok in tokens
        if len(tok) > 1 and tok not in STOP_WORDS
    ]
    return " ".join(filtered)


def interpolate_answer(template: str, config: Dict[str, str]) -> str:
    """Replace dynamic college & VTU placeholders from SQLite config."""
    result = template
    for key, val in config.items():
        result = result.replace(f"{{{{{key}}}}}", val)
    return result


def get_chatbot_response(
    user_query: str,
    faqs: List[Dict],
    config: Dict[str, str],
) -> Dict:
    """
    Compare preprocessed user query against stored FAQ questions using
    TF-IDF Vectorizer and Cosine Similarity.
    """
    processed_query = preprocess_text(user_query)
    threshold = float(config.get("similarity_threshold", "0.20"))

    if not processed_query or not faqs:
        return {
            "answer": (
                f"Please enter a specific question about {config.get('college_name', 'our college')}, "
                "admissions, courses, facilities, or VTU academics."
            ),
            "matched_question": None,
            "category": None,
            "similarity": 0.0,
            "is_fallback": True,
            "suggestions": [f["question"] for f in faqs[:3]],
        }

    corpus = [
        preprocess_text(f"{faq['question']} {faq['question']} {faq.get('keywords', '')}")
        for faq in faqs
    ]

    vectorizer = TfidfVectorizer(ngram_range=(1, 2))
    tfidf_matrix = vectorizer.fit_transform(corpus + [processed_query])

    faq_vectors = tfidf_matrix[:-1]
    query_vector = tfidf_matrix[-1]
    scores = cosine_similarity(query_vector, faq_vectors).flatten()

    ranked_indices = scores.argsort()[::-1]
    best_idx = int(ranked_indices[0])
    best_score = float(scores[best_idx])

    if best_score < threshold:
        top_suggestions = [faqs[int(i)]["question"] for i in ranked_indices[:3]]
        return {
            "answer": (
                "I could not find an exact match for that question in my knowledge base. "
                f"Please try rephrasing, select one of the suggested questions, or contact "
                f"{config.get('contact_email', 'the college office')} "
                f"({config.get('contact_phone', '')})."
            ),
            "matched_question": None,
            "category": None,
            "similarity": round(best_score, 4),
            "is_fallback": True,
            "suggestions": top_suggestions,
        }

    best_faq = faqs[best_idx]
    related = [faqs[int(i)]["question"] for i in ranked_indices[1:4]]

    return {
        "answer": interpolate_answer(best_faq["answer"], config),
        "matched_question": best_faq["question"],
        "category": best_faq["category"],
        "similarity": round(best_score, 4),
        "is_fallback": False,
        "suggestions": related,
    }
