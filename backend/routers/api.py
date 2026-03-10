from fastapi import APIRouter, Depends, UploadFile, File, Form, HTTPException
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from typing import List
from database import get_db
import models
from pydantic import BaseModel
import os
import asyncio
from services.ingest_service import extract_text, save_uploaded_file
from services.llm_utils import extract_document_entities
from services.contradiction_engine import run_contradictions
from services.research_agent import run_research_agent
from services.scoring_engine import compute_five_cs
from services.cam_generator import generate_cam_documents

router = APIRouter(prefix="/cases")

class CaseCreate(BaseModel):
    company_name: str
    sector: str
    loan_ask_cr: float
    tenor_months: int

class DDEntryInput(BaseModel):
    field_key: str
    field_label: str
    selected_value: str
    score_delta: int
    officer_note: str = ""

@router.post("")
def create_case(case_in: CaseCreate, db: Session = Depends(get_db)):
    case = models.Case(**case_in.dict())
    db.add(case)
    db.commit()
    db.refresh(case)
    return case

@router.get("")
def list_cases(db: Session = Depends(get_db)):
    return db.query(models.Case).all()

@router.get("/{case_id}")
def get_case(case_id: str, db: Session = Depends(get_db)):
    c = db.query(models.Case).filter(models.Case.id == case_id).first()
    if not c: raise HTTPException(404)
    # Return composed object
    return {
        **{col.name: getattr(c, col.name) for col in c.__table__.columns},
        "contradictions": c.contradictions,
        "research_findings": c.research_findings,
        "dd_entries": c.dd_entries,
        "documents": [{"id": d.id, "filename": d.filename, "doc_type": d.doc_type} for d in c.documents]
    }

@router.delete("/{case_id}")
def delete_case(case_id: str, db: Session = Depends(get_db)):
    db.query(models.Case).filter(models.Case.id == case_id).delete()
    db.commit()
    return {"status": "ok"}

@router.post("/{case_id}/documents")
async def upload_document(case_id: str, file: UploadFile = File(...), doc_type: str = Form(...), db: Session = Depends(get_db)):
    tmp_path = await save_uploaded_file(file)
    doc = models.Document(
        case_id=case_id,
        filename=file.filename,
        doc_type=doc_type
    )
    db.add(doc)
    db.commit()
    return {"id": doc.id, "tmp_path": tmp_path} # tmp_path passing is hacky but functional for prototype extraction

@router.post("/{case_id}/ingest")
async def trigger_extraction(case_id: str, db: Session = Depends(get_db)):
    c = db.query(models.Case).filter(models.Case.id == case_id).first()
    if not c: raise HTTPException(404)
    c.status = models.CaseStatus.Researching
    
    docs = db.query(models.Document).filter(models.Document.case_id == case_id).all()
    # Mocking standard filepaths to "raw data" for the MVP scope
    # Normally we read from the actual S3/disk. For Demo we assume text is pushed or we extract it via LLM.
    for doc in docs:
        if not doc.extracted_json:
            # We seed extracted JSON for the demo otherwise
            pass
    db.commit()
    return {"status": "Ingestion triggered in background"}

@router.post("/{case_id}/contradictions")
def run_cc(case_id: str, db: Session = Depends(get_db)):
    flags = run_contradictions(db, case_id)
    return flags

@router.get("/{case_id}/contradictions")
def get_cc(case_id: str, db: Session = Depends(get_db)):
    return db.query(models.ContradictionFlag).filter(models.ContradictionFlag.case_id == case_id).all()

@router.post("/{case_id}/research")
async def run_res(case_id: str, db: Session = Depends(get_db)):
    flags = await run_research_agent(db, case_id)
    return flags

@router.get("/{case_id}/research")
def get_res(case_id: str, db: Session = Depends(get_db)):
    return db.query(models.ResearchFinding).filter(models.ResearchFinding.case_id == case_id).all()

@router.post("/{case_id}/dd")
def submit_dd(case_id: str, dd: DDEntryInput, db: Session = Depends(get_db)):
    # Check if exists, overwrite
    existing = db.query(models.DDEntry).filter(models.DDEntry.case_id == case_id, models.DDEntry.field_key == dd.field_key).first()
    if existing:
        existing.selected_value = dd.selected_value
        existing.score_delta = dd.score_delta
        existing.officer_note = dd.officer_note
    else:
        entry = models.DDEntry(case_id=case_id, **dd.dict())
        db.add(entry)
    db.commit()
    return {"status": "ok"}

@router.get("/{case_id}/score")
def get_score_breakdown(case_id: str, db: Session = Depends(get_db)):
    return compute_five_cs(db, case_id)

@router.post("/{case_id}/score")
def compute_score(case_id: str, db: Session = Depends(get_db)):
    return compute_five_cs(db, case_id)

@router.post("/{case_id}/cam")
async def generate_cam(case_id: str, db: Session = Depends(get_db)):
    case = db.query(models.Case).filter(models.Case.id == case_id).first()
    case.status = models.CaseStatus.CAM_Ready
    db.commit()
    paths = await generate_cam_documents(db, case_id)
    return paths

@router.get("/{case_id}/cam/download/docx")
def download_docx(case_id: str):
    path = f"/tmp/cams/cam_{case_id}.docx"
    if os.path.exists(path):
        return FileResponse(path, filename=f"CAM_{case_id}.docx")
    raise HTTPException(404, "File not generated yet")
    
@router.get("/{case_id}/cam/download/pdf")
def download_pdf(case_id: str):
    path = f"/tmp/cams/cam_{case_id}.pdf"
    if os.path.exists(path):
        return FileResponse(path, filename=f"CAM_{case_id}.pdf")
    raise HTTPException(404, "File not generated yet")

