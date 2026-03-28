from flask import Blueprint, jsonify
from models.db import get_db

hr_bp = Blueprint("hr", __name__)


@hr_bp.route("/filtered", methods=["GET"])
def filtered():
    conn = get_db()
    rows = conn.execute(
        "SELECT id, candidate, position, email, phone, decision, final_score FROM sessions"
    ).fetchall()
    data = []
    for r in rows:
        sid, candidate, position, email, phone, decision, final_score = r
        responses = conn.execute(
            "SELECT bot, answer, score, remark, is_ai, ai_reason FROM responses WHERE session_id = ? ORDER BY rowid",
            (sid,)
        ).fetchall()
        resume_row = conn.execute(
            "SELECT resume_text FROM sessions WHERE id = ?", (sid,)
        ).fetchone()
        qa_list = [
            {
                "question":  row[0],
                "answer":    row[1],
                "score":     row[2],
                "remark":    row[3],
                "is_ai":     bool(row[4]),
                "ai_reason": row[5],
            }
            for row in responses
        ]
        data.append({
            "session_id":  sid,
            "candidate":   candidate,
            "position":    position,
            "email":       email,
            "phone":       phone,
            "decision":    decision or "pending",
            "final_score": final_score or 0,
            "responses":   qa_list,
            "resume_text": resume_row[0] if resume_row else "",
        })
    conn.close()
    return jsonify(data)


@hr_bp.route("/<int:session_id>/select", methods=["POST"])
def select_candidate(session_id):
    conn = get_db()
    conn.execute(
        "UPDATE sessions SET decision = 'selected' WHERE id = ?",
        (session_id,)
    )
    conn.commit()
    conn.close()
    return jsonify({"success": True, "decision": "selected"})