from flask import Flask
from flask_cors import CORS
from routes.auth_routes import auth_bp
from routes.interview_routes import interview_bp
from routes.hr_routes import hr_bp
from models.db import init_db

app = Flask(__name__)
CORS(app)

init_db()

app.register_blueprint(auth_bp, url_prefix="/api/auth")
app.register_blueprint(interview_bp, url_prefix="/api/candidates")
app.register_blueprint(hr_bp, url_prefix="/api/candidates")

if __name__ == "__main__":
    app.run(debug=True, port=5000)