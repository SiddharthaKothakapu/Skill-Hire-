from flask import Blueprint, request, jsonify
from models.db import get_db

auth_bp = Blueprint("auth", __name__)

@auth_bp.route("/login", methods=["POST"])
def login():
    data = request.json
    username = data.get("username") or data.get("email")
    password = data.get("password")

    conn = get_db()
    user = conn.execute(
        "SELECT role FROM users WHERE username=? AND password=?", (username, password)
    ).fetchone()
    conn.close()

    if user:
        return jsonify({"success": True, "role": user[0]})
    return jsonify({"success": False, "role": "fail"})