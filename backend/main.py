from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from database import engine, Base
import models
from routers.api import router as cases_router

app = FastAPI(title="Intelli-Credit Backend v2")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(cases_router, prefix="/api")

@app.get("/health")
def health_check():
    return {"status": "ok", "message": "Intelli-Credit API is running"}
