from flask import Blueprint, jsonify, request
from models.db import get_db

hr_bp = Blueprint("hr", __name__)

@hr_bp.route("/filtered", methods=["GET"])
def filtered():
    conn = get_db()
    sessions = conn.execute("SELECT id, candidate, position, decision FROM sessions").fetchall()
    rows = conn.execute("SELECT * FROM responses").fetchall()
    conn.close()

    session_map = {
        s[0]: {"candidate": s[1], "position": s[2], "decision": s[3]}
        for s in sessions
    }

    grouped = {}
    for r in rows:
        sid = r[0]
        if sid not in grouped:
            meta = session_map.get(sid, {})
            grouped[sid] = {
                "session_id": sid,
                "candidate": meta.get("candidate", f"Candidate #{sid}"),
                "position": meta.get("position", "—"),
                "decision": meta.get("decision", "pending"),
                "agents": [],
                "avg_score": 0,
            }
        grouped[sid]["agents"].append({
            "bot": r[1], "answer": r[2], "score": r[3], "remark": r[4],
        })

    result = []
    for sid, s in grouped.items():
        scores = [a["score"] for a in s["agents"]]
        s["avg_score"] = round(sum(scores) / len(scores), 1) if scores else 0
        s["final_score"] = s["avg_score"]
        result.append(s)

    result.sort(key=lambda x: x["avg_score"], reverse=True)
    return jsonify(result)


@hr_bp.route("/<int:session_id>/status", methods=["POST"])
def update_status(session_id):
    data = request.get_json()
    new_status = data.get("status")

    valid = ["pending", "accepted", "rejected"]
    if new_status not in valid:
        return jsonify({"error": f"Invalid status. Must be one of {valid}"}), 400

    conn = get_db()
    session = conn.execute(
        "SELECT id FROM sessions WHERE id = ?", (session_id,)
    ).fetchone()

    if not session:
        conn.close()
        return jsonify({"error": "Session not found"}), 404

    conn.execute(
        "UPDATE sessions SET decision = ? WHERE id = ?", (new_status, session_id)
    )
    conn.commit()
    conn.close()
    return jsonify({"success": True, "status": new_status})


# ── Job Roles ────────────────────────────────────────────────────

@hr_bp.route("/jobs", methods=["GET"])
def get_jobs():
    conn = get_db()
    rows = conn.execute(
        "SELECT id, title, department, type, location, description, tags, active FROM jobs"
    ).fetchall()
    conn.close()
    jobs = []
    for r in rows:
        jobs.append({
            "id": r[0], "title": r[1], "department": r[2],
            "type": r[3], "location": r[4], "description": r[5],
            "tags": r[6], "active": bool(r[7])
        })
    return jsonify(jobs)


@hr_bp.route("/jobs", methods=["POST"])
def add_job():
    data = request.get_json()
    conn = get_db()
    conn.execute(
        "INSERT INTO jobs (title, department, type, location, description, tags, active) VALUES (?,?,?,?,?,?,1)",
        (
            data.get("title"), data.get("department"), data.get("type"),
            data.get("location"), data.get("description"), data.get("tags")
        )
    )
    conn.commit()
    conn.close()
    return jsonify({"success": True})


@hr_bp.route("/jobs/<int:job_id>", methods=["PUT"])
def update_job(job_id):
    data = request.get_json()
    conn = get_db()
    conn.execute(
        "UPDATE jobs SET title=?, department=?, type=?, location=?, description=?, tags=?, active=? WHERE id=?",
        (
            data.get("title"), data.get("department"), data.get("type"),
            data.get("location"), data.get("description"), data.get("tags"),
            1 if data.get("active") else 0, job_id
        )
    )
    conn.commit()
    conn.close()
    return jsonify({"success": True})


@hr_bp.route("/jobs/<int:job_id>", methods=["DELETE"])
def delete_job(job_id):
    conn = get_db()
    conn.execute("DELETE FROM jobs WHERE id = ?", (job_id,))
    conn.commit()
    conn.close()
    return jsonify({"success": True})