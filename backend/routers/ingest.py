import os
from fastapi import APIRouter, APIRouter, Depends, UploadFile, File, Form, HTTPException
from sqlalchemy.orm import Session
from database import get_db
from models import Case, Document
from services.ingest_service import process_document
from services.llm_utils import extract_document_entities
import uuid

router = APIRouter(prefix="/api/ingest", tags=["Ingest"])

@router.post("/upload")
async def upload_document(
    case_id: str = Form(None),
    doc_type: str = Form(...),
    file: UploadFile = File(...),
    db: Session = Depends(get_db)
):
    if not case_id:
        case_id = str(uuid.uuid4())
        new_case = Case(id=case_id, borrower_name="New Case", status="Ingesting")
        db.add(new_case)
        db.commit()
    
    content = await file.read()
    
    doc_record = Document(case_id=case_id, filename=file.filename, doc_type=doc_type)
    db.add(doc_record)
    db.commit()
    
    text = process_document(content, file.filename)
    
    extracted_data = extract_document_entities(text, doc_type)
    
    return {
        "case_id": case_id,
        "doc_id": doc_record.id,
        "extracted_data": extracted_data
    }

@router.get("/cases")
def list_cases(db: Session = Depends(get_db)):
    cases = db.query(Case).all()
    return cases
