from flask import Blueprint, request, jsonify
from services.agents.technical import technical_agent
from services.agents.communication import communication_agent
from services.agents.problem import problem_agent
from services.agents.final import final_agent
try:
    from services.agents.detector import detect_ai
except ImportError:
    def detect_ai(text):
        return {"is_ai": False, "confidence": 0.0, "reason": "Detector not available", "heuristic_score": 0, "phrase_hits": 0, "is_copied": False}

import PyPDF2
import docx2txt
import io
import json
import os

try:
    import openai
    openai.api_key = os.environ.get("OPENAI_API_KEY", "")
    OPENAI_AVAILABLE = bool(openai.api_key)
except ImportError:
    OPENAI_AVAILABLE = False

interview_bp = Blueprint("interview", __name__)
sessions = {}  # In-memory session store

TOTAL_QUESTIONS = 5


# ── Resume text extraction ────────────────────────────────────────────
def extract_resume_text(resume_file):
    if not resume_file:
        return ""
    try:
        content = resume_file.read()
        filename = resume_file.filename.lower()
        if filename.endswith(".pdf"):
            reader = PyPDF2.PdfReader(io.BytesIO(content))
            text = "\n".join(page.extract_text() or "" for page in reader.pages)
        elif filename.endswith(".docx"):
            text = docx2txt.process(io.BytesIO(content))
        else:
            text = content.decode("utf-8", errors="ignore")
        return text[:3000].strip()
    except Exception as e:
        print(f"Resume parse error: {e}")
        return ""


# ── Generate questions via OpenAI (or fallback) ───────────────────────
def generate_questions(position, resume_text, n=TOTAL_QUESTIONS):
    if OPENAI_AVAILABLE and resume_text:
        try:
            prompt = (
                f"You are an expert technical interviewer. The candidate is applying for '{position}'.\n"
                f"Their resume summary:\n{resume_text[:1500]}\n\n"
                f"Generate exactly {n} interview questions tailored to this candidate's profile and role. "
                f"Mix technical, behavioural, and problem-solving questions. "
                f"Return ONLY a JSON array of {n} question strings, no extra text."
            )
            response = openai.chat.completions.create(
                model="gpt-4o-mini",
                messages=[{"role": "user", "content": prompt}],
                max_tokens=600,
                temperature=0.7,
            )
            raw = response.choices[0].message.content.strip()
            raw = raw.replace("```json", "").replace("```", "").strip()
            questions = json.loads(raw)
            if isinstance(questions, list) and len(questions) >= n:
                return questions[:n]
        except Exception as e:
            print(f"OpenAI question generation failed: {e}")

    # Fallback: position-aware generic questions
    return [
        f"Can you walk me through a recent project you worked on related to {position}?",
        f"What are the core technical skills required for {position}, and how do you rate yourself?",
        "Describe a time you had to solve a complex problem under pressure. What was your approach?",
        "How do you stay up to date with the latest developments in your field?",
        f"Where do you see yourself in 3 years, and how does this {position} role fit that goal?",
    ][:n]


# ── POST /api/candidates/apply ────────────────────────────────────────
@interview_bp.route("/apply", methods=["POST"])
def apply():
    data = request.form or {}
    full_name = data.get("fullName", "Candidate")
    position  = data.get("position", "General")
    email     = data.get("email", "")
    phone     = data.get("phone", "")
    experience = data.get("experience", "")

    resume_file = request.files.get("resume")
    resume_text = extract_resume_text(resume_file)

    questions = generate_questions(position, resume_text)

    from models.db import get_db
    conn = get_db()
    c = conn.cursor()
    c.execute(
        "INSERT INTO sessions (candidate, position, email, phone, resume_text, decision) VALUES (?,?,?,?,?,?)",
        (full_name, position, email, phone, resume_text, "pending")
    )
    sid = c.lastrowid
    conn.commit()
    conn.close()

    sessions[sid] = {
        "questions": questions,
        "answer_count": 0,
        "candidate": full_name,
        "position": position,
        "all_answers": [],
    }

    return jsonify({
        "candidateId": sid,
        "question": questions[0],
        "questionNumber": 1,
        "totalQuestions": TOTAL_QUESTIONS,
    })


# ── POST /api/candidates/<id>/answers ────────────────────────────────
@interview_bp.route("/<int:id>/answers", methods=["POST"])
def answers(id):
    data   = request.get_json(silent=True) or {}
    answer = data.get("answer", "").strip()
    question = data.get("question", "")

    if id not in sessions:
        return jsonify({"error": "Session not found"}), 404

    sess = sessions[id]
    answer_count = sess["answer_count"]

    # Score the answer
    tech  = technical_agent(answer)
    comm  = communication_agent(answer)
    prob  = problem_agent(answer)
    detection = detect_ai(answer)

    scores = {
        "technical":     {"score": tech["score"],  "remark": tech["remark"]},
        "communication": {"score": comm["score"],  "remark": comm["remark"]},
        "problem":       {"score": prob["score"],  "remark": prob["remark"]},
    }

    # Store in DB
    from models.db import get_db
    conn = get_db()
    c = conn.cursor()
    is_ai    = 1 if detection.get("is_ai") else 0
    ai_reason = detection.get("reason", "")
    avg_score = round((tech["score"] + comm["score"] + prob["score"]) / 3, 1)
    c.execute(
        "INSERT INTO responses (session_id, bot, answer, score, remark, is_ai, ai_reason) VALUES (?,?,?,?,?,?,?)",
        (id, question, answer, avg_score, tech["remark"], is_ai, ai_reason)
    )
    conn.commit()
    conn.close()

    sess["answer_count"] += 1
    sess["all_answers"].append(answer)

    # More questions?
    next_idx = sess["answer_count"]
    if next_idx < TOTAL_QUESTIONS:
        return jsonify({
            "status": "next",
            "scores": scores,
            "detection": detection,
            "nextQuestion": sess["questions"][next_idx],
            "questionNumber": next_idx + 1,
            "totalQuestions": TOTAL_QUESTIONS,
        })

    # All done — compute final result
    final = final_agent(sess["all_answers"])
    final_score = final.get("final_score", 0)
    decision = "rejected" if final_score < 7 else "review"
    final["decision"] = decision

    from models.db import get_db as gdb
    conn2 = gdb()
    conn2.execute(
        "UPDATE sessions SET decision=?, final_score=? WHERE id=?",
        (decision, final_score, id)
    )
    conn2.commit()
    conn2.close()

    return jsonify({
        "status": "done",
        "scores": scores,
        "detection": detection,
        "final_result": final,
    })