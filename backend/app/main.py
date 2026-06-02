from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.api.routes import applications, ats, auth, cover_letters, jobs, resumes, tailor
from app.config import get_settings
from app.database import init_db
from app.services.gemini import gemini_service

settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    Path(settings.upload_dir).mkdir(parents=True, exist_ok=True)
    init_db()
    yield


app = FastAPI(
    title="AI Career OS API",
    description="Resume optimization, ATS scoring, and job application management",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

API_PREFIX = "/api"
app.include_router(auth.router, prefix=API_PREFIX)
app.include_router(resumes.router, prefix=API_PREFIX)
app.include_router(jobs.router, prefix=API_PREFIX)
app.include_router(ats.router, prefix=API_PREFIX)
app.include_router(tailor.router, prefix=API_PREFIX)
app.include_router(cover_letters.router, prefix=API_PREFIX)
app.include_router(applications.router, prefix=API_PREFIX)


@app.get("/")
def root():
    return {
        "name": "AI Career OS API",
        "docs": "/docs",
        "gemini_configured": gemini_service.is_available,
    }


@app.get("/health")
def health():
    return {"status": "ok", "gemini": gemini_service.is_available}


@app.exception_handler(Exception)
async def global_exception_handler(request, exc):
    return JSONResponse(
        status_code=500,
        content={"detail": "An unexpected error occurred. Please try again later."},
    )
