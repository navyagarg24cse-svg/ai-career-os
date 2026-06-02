# AI Career OS

A full-stack web application for resume optimization, ATS scoring, job description analysis, cover letter generation, and application tracking.

## Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | React, Vite, Tailwind CSS |
| Backend | FastAPI (Python) |
| Database | SQLite |
| AI | Google Gemini API (optional; heuristic fallbacks when unset) |
| Auth | Local JWT authentication |

## Features

1. **Resume Upload** — Upload PDF/DOCX, extract text, parse structured data
2. **Job Description Analysis** — Extract keywords and required skills
3. **ATS Score Checker** — Match percentage, matched/missing keywords and skills
4. **Resume Tailoring** — Optimized bullets, improvements, customized summary
5. **Cover Letter Generator** — Tailored cover letters from resume + job
6. **Application Tracker** — Company, role, status, date, notes

## Project Structure

```
ai-career-os/
├── backend/
│   ├── app/
│   │   ├── api/routes/      # REST endpoints
│   │   ├── models/          # SQLAlchemy models
│   │   ├── schemas/         # Pydantic schemas
│   │   ├── services/        # Business logic + Gemini
│   │   ├── utils/           # Security helpers
│   │   ├── config.py
│   │   ├── database.py
│   │   └── main.py
│   ├── uploads/
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── api/             # API client
│   │   ├── components/
│   │   ├── context/
│   │   └── pages/
│   ├── package.json
│   └── .env.example
├── .env.example
└── README.md
```

## Quick Start

### Prerequisites

- Python 3.11+
- Node.js 18+

### Backend

```bash
cd backend
python -m venv venv

# Windows
venv\Scripts\activate

# macOS/Linux
source venv/bin/activate

pip install -r requirements.txt
copy .env.example .env   # Windows
# cp .env.example .env   # macOS/Linux

# Edit .env — set SECRET_KEY and optionally GEMINI_API_KEY

uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

API docs: http://localhost:8000/docs

### Frontend

```bash
cd frontend
npm install
copy .env.example .env   # Windows — VITE_API_URL=http://localhost:8000
npm run dev
```

App: http://localhost:5173

## Environment Variables

### Backend (`backend/.env`)

| Variable | Description |
|----------|-------------|
| `DATABASE_URL` | SQLite connection string (default: `sqlite:///./career_os.db`) |
| `SECRET_KEY` | JWT signing secret |
| `GEMINI_API_KEY` | Google Gemini API key (optional) |
| `GEMINI_MODEL` | Model name (default: `gemini-2.0-flash`) |
| `UPLOAD_DIR` | Resume upload directory |
| `CORS_ORIGINS` | Comma-separated frontend origins |

### Frontend (`frontend/.env`)

| Variable | Description |
|----------|-------------|
| `VITE_API_URL` | Backend base URL (default: `http://localhost:8000`) |

## API Overview

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Create account |
| POST | `/api/auth/login` | Login (form: username=email, password) |
| GET | `/api/auth/me` | Current user |
| POST | `/api/resumes/upload` | Upload resume |
| GET | `/api/resumes` | List resumes |
| POST | `/api/jobs/analyze` | Analyze job description |
| POST | `/api/ats/score` | ATS match score |
| POST | `/api/tailor` | Tailor resume |
| POST | `/api/cover-letters/generate` | Generate cover letter |
| CRUD | `/api/applications` | Application tracker |

All routes except auth require `Authorization: Bearer <token>`.

## Gemini Integration

When `GEMINI_API_KEY` is set, resume parsing, job analysis, ATS suggestions, tailoring, and cover letters use Gemini. Without it, the app uses heuristic/rule-based fallbacks so the MVP remains fully functional.

## License

MIT
