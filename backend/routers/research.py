from fastapi import APIRouter, Depends, BackgroundTasks
from sqlalchemy.orm import Session
from database import get_db
from models import Case, ResearchFinding
from services.research_agent import synthesize_findings

router = APIRouter(prefix="/api/research", tags=["Research"])

@router.post("/{case_id}/run")
def run_research(case_id: str, background_tasks: BackgroundTasks, db: Session = Depends(get_db)):
    case = db.query(Case).filter(Case.id == case_id).first()
    if not case:
        return {"error": "Case not found"}
    
    # Run in background to not block UI
    background_tasks.add_task(synthesize_findings, case_id, case.borrower_name, case.sector or "General")
    
    case.status = "Researching"
    db.commit()
    
    return {"status": "Research started in background"}

@router.get("/{case_id}/findings")
def get_findings(case_id: str, db: Session = Depends(get_db)):
    findings = db.query(ResearchFinding).filter(ResearchFinding.case_id == case_id).all()
    return findings
