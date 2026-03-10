from fastapi import APIRouter, Depends, BackgroundTasks
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
import os
from database import get_db
from models import Case
from services.scoring_engine import calculate_score
from services.cam_generator import generate_cam_word, generate_cam_pdf

router = APIRouter(prefix="/api/scoring", tags=["Scoring"])

EXPORTS_DIR = os.path.join(os.path.dirname(__file__), "..", "exports")
os.makedirs(EXPORTS_DIR, exist_ok=True)

@router.post("/{case_id}/run")
def run_scoring(case_id: str, db: Session = Depends(get_db)):
    result = calculate_score(case_id, db)
    if not result: return {"error": "Case not found"}
    
    case = db.query(Case).filter(Case.id == case_id).first()
    
    # Generate CAMs
    docx_path = os.path.join(EXPORTS_DIR, f"{case_id}.docx")
    pdf_path = os.path.join(EXPORTS_DIR, f"{case_id}.pdf")
    
    generate_cam_word(case, result, docx_path)
    generate_cam_pdf(case, result, pdf_path)
    
    case.status = "CAM Ready"
    db.commit()
    
    return {
        "status": "success",
        "score_data": result,
        "cam_word_url": f"/api/scoring/{case_id}/download/docx",
        "cam_pdf_url": f"/api/scoring/{case_id}/download/pdf"
    }

@router.get("/{case_id}/download/{ext}")
def download_cam(case_id: str, ext: str):
    path = os.path.join(EXPORTS_DIR, f"{case_id}.{ext}")
    if os.path.exists(path):
        return FileResponse(path, filename=f"CAM_{case_id}.{ext}")
    return {"error": "File not found"}
