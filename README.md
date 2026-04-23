# SkillHire AI

AI-powered recruitment platform that conducts structured video interviews, evaluates candidates across three dimensions, and surfaces the best talent automatically.

## Features
- 🎥 Camera-based video interviews with face detection
- 🤖 3 AI agents scoring technical, communication & problem-solving
- 🔍 AI-generated answer detection
- 👔 HR dashboard with candidate management
- 💼 HR-managed job roles

## Tech Stack
- **Frontend:** React + Vite
- **Backend:** Python Flask + SQLite
- **AI:** Featherless AI (DeepSeek V3)

## Setup

### Backend
cd backend
pip install -r requirements.txt
set FEATHERLESS_API_KEY=rc_809c2652b0a9fb75080e091278514a7567042f544e07317c87152f9d5599862d
python app.py

### Frontend
cd frontend
npm install
npm run dev

## Environment Variables
| Variable | Description |
|---|---|
| `FEATHERLESS_API_KEY` |rc_809c2652b0a9fb75080e091278514a7567042f544e07317c87152f9d5599862d |