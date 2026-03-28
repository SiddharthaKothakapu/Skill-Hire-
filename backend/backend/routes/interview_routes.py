from flask import Blueprint, request, jsonify
from services.agents.technical import technical_agent
from services.agents.communication import communication_agent
from services.agents.problem import problem_agent
from services.agents.final import final_agent
from services.agents.detector import detector_agent
from services.ai_service import ask_ai
from models.db import get_db

interview_bp = Blueprint("interview", __name__)
TOTAL_QUESTIONS = 7


def generate_first_question(position, resume_text):
    prompt = f"""You are Sarah, a senior technical interviewer at a top tech company interviewing a candidate for {position}.

Candidate resume:
{resume_text if resume_text else "No resume provided."}

Start the interview naturally like a real human interviewer would.
- Greet them briefly and jump into the first question
- Pick the most impressive or interesting project/skill from their resume
- Ask something that makes them think and explain their thought process
- Sound warm, curious, and conversational — not robotic

Keep it under 3 sentences total. Return ONLY what you would say, nothing else.

Example tone: "Hey! I had a look at your resume and I'm curious about [specific project]. Walk me through how you approached [specific challenge] — what was your thinking there?"
"""
    return ask_ai(
        prompt,
        system="You are Sarah, a warm but sharp senior technical interviewer. You sound human, curious, and direct. Never sound like a bot or a form.",
        max_tokens=120
    )


def generate_followup_question(position, resume_text, conversation_history, question_number):
    history_text = "\n".join([
        f"Interviewer: {item['question']}\nCandidate: {item['answer']}"
        for item in conversation_history
    ])

    is_last = question_number == TOTAL_QUESTIONS

    prompt = f"""You are Sarah, a senior technical interviewer at a top tech company interviewing a candidate for {position}.

Candidate resume:
{resume_text if resume_text else "No resume provided."}

Interview conversation so far:
{history_text}

This is question {question_number} of {TOTAL_QUESTIONS}.
{"This is your LAST question — make it count. Ask something that reveals how they think under pressure or handle failure." if is_last else ""}

Your job now:
- React naturally to what they just said (acknowledge something specific they said)
- Then ask your next question
- Keep pulling from their resume — specific projects, technologies, decisions they made
- Mix in situational questions: "What would you do if...", "Tell me about a time when...", "How would you handle..."
- If their answer was vague, call it out nicely: "That's interesting but can you give me a concrete example?"
- If their answer was strong, dig deeper: "Nice — so how did you actually implement that?"
- Sound natural, conversational, human

Under 3 sentences. Return ONLY what you would say as the interviewer.
"""
    return ask_ai(
        prompt,
        system="You are Sarah, a warm but sharp senior technical interviewer. React like a human. Be conversational, specific, and direct.",
        max_tokens=120
    )


@interview_bp.route("/apply", methods=["POST"])
def apply():
    full_name = request.form.get("fullName")
    position = request.form.get("position")
    email = request.form.get("email", "")
    phone = request.form.get("phone", "")
    resume_file = request.files.get("resume")

    resume_text = ""
    if resume_file:
        try:
            resume_text = resume_file.read().decode("utf-8", errors="ignore")[:3000]
        except Exception as e:
            print(f"Resume read error: {e}")

    conn = get_db()
    c = conn.cursor()
    c.execute(
        """INSERT INTO sessions
           (candidate, email, phone, position, answer_count, resume)
           VALUES (?, ?, ?, ?, 0, ?)""",
        (full_name, email, phone, position, resume_text)
    )
    conn.commit()
    sid = c.lastrowid
    conn.close()

    first_question = generate_first_question(position, resume_text)

    return jsonify({
        "candidateId": sid,
        "question": first_question,
        "questionNumber": 1,
        "totalQuestions": TOTAL_QUESTIONS
    })


@interview_bp.route("/<int:id>/answers", methods=["POST"])
def answers(id):
    conn = get_db()
    c = conn.cursor()

    session = c.execute(
        "SELECT id, candidate, position, answer_count, resume FROM sessions WHERE id = ?", (id,)
    ).fetchone()

    if not session:
        conn.close()
        return jsonify({"error": "Session not found"}), 404

    answer_count = session[3]
    resume_text = session[4] or ""
    position = session[2]

    data = request.get_json()
    answer = data.get("answer", "")
    current_question = data.get("question", "")

    tech = technical_agent(answer)
    comm = communication_agent(answer)
    prob = problem_agent(answer)
    detection = detector_agent(answer)

    scores = {
        "technical": tech,
        "communication": comm,
        "problem": prob,
    }

    answer_count += 1
    c.execute(
        "INSERT INTO responses VALUES (?, ?, ?, ?, ?)",
        (id, current_question, answer, tech["score"], tech["remark"])
    )
    c.execute(
        "UPDATE sessions SET answer_count = ? WHERE id = ?",
        (answer_count, id)
    )
    conn.commit()

    if answer_count >= TOTAL_QUESTIONS:
        all_answers = c.execute(
            "SELECT answer FROM responses WHERE session_id = ? ORDER BY rowid",
            (id,)
        ).fetchall()

        answers_list = [row[0] for row in all_answers]
        final = final_agent(answers_list)

        c.execute(
            """UPDATE sessions
               SET final_score = ?, decision = ?, summary = ?
               WHERE id = ?""",
            (final.get("final_score", 0), final.get("decision", "rejected"),
             final.get("summary", ""), id)
        )
        conn.commit()
        conn.close()

        # ✅ Do NOT send decision/score to candidate
        return jsonify({
            "scores": scores,
            "detection": detection,
            "status": "done"
        })

    all_qa = c.execute(
        "SELECT bot, answer FROM responses WHERE session_id = ? ORDER BY rowid",
        (id,)
    ).fetchall()
    conn.close()

    conversation_history = [{"question": q, "answer": a} for q, a in all_qa]

    next_question = generate_followup_question(
        position, resume_text, conversation_history, answer_count + 1
    )

    return jsonify({
        "scores": scores,
        "detection": detection,
        "status": "next",
        "nextQuestion": next_question,
        "questionNumber": answer_count + 1,
        "totalQuestions": TOTAL_QUESTIONS
    })