# AI-Based Multi-College Enquiry Chatbot for VTU-Affiliated Engineering Colleges

Complete multi-college academic enquiry portal and NLP chatbot supporting institutions under the **Visvesvaraya Technological University (VTU) Belagavi Regional Centre**.

## Technology Stack

- **Frontend:** HTML5, CSS3, JavaScript
- **Backend:** Python 3, Flask 3.1
- **Database:** SQLite (`database/college.db`) — 14 relational tables with foreign keys
- **AI / NLP Engine:** Text preprocessing (lowercasing, tokenization, stop-word removal, domain synonyms), TF-IDF Vectorizer (1–2 n-grams), Cosine Similarity
- **IDE:** Visual Studio Code

## 14-Table SQLite Architecture

1. `Colleges` (Official VTU Belagavi regional directory — 32 institutions across 9 districts)
2. `College_Admins` (`super_admin` & college-scoped `college_admin` accounts)
3. `Students` (Student accounts with saved `selected_college_id`)
4. `Departments` (`college_id` FK)
5. `Courses` (`college_id` FK)
6. `Faculty` (`college_id` FK)
7. `Admissions` (`college_id` FK)
8. `Fee_Structure` (`college_id` FK)
9. `Facilities` (`college_id` FK)
10. `Placements` (`college_id` FK)
11. `VTU_Academic_Information` (University-wide CIE, SEE, SGPA/CGPA, Attendance, Results)
12. `FAQ` (`college_id` nullable FK for college-specific vs global VTU FAQs)
13. `Chat_History` (`student_id` FK, `college_id` FK)
14. `College_Update_History` (`college_id` FK — automatic update audit trail)

## Running Locally in Visual Studio Code

```bash
cd college-enquiry-chatbot
python -m venv venv
# Windows: venv\Scripts\activate  |  macOS/Linux: source venv/bin/activate
pip install -r requirements.txt
python database.py
python app.py
```

Open `http://127.0.0.1:5000` in your browser.
