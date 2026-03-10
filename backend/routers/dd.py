from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from pydantic import BaseModel
import json
from database import get_db
from models import Case
from services.llm_utils import call_llm, clean_json

router = APIRouter(prefix="/api/dd", tags=["Due Diligence"])

class DDInput(BaseModel):
    capacity_utilization: str
    plant_condition: str
    inventory_observation: str
    worker_presence: str
    management_cooperation: str
    succession_planning: str
    rpt_explanation: str
    business_plan: str
    additional_notes: str

@router.post("/{case_id}")
def submit_dd(case_id: str, dd_input: DDInput, db: Session = Depends(get_db)):
    case = db.query(Case).filter(Case.id == case_id).first()
    if not case: return {"error": "Case not found"}
    
    # Calculate score delta
    score_delta = 0
    cap_scores = {"<30%": -20, "30-50%": -12, "50-70%": -5, "70-85%": 0, ">85%": 5}
    cond_scores = {"Poor": -10, "Fair": -5, "Good": 0, "Excellent": 5}
    inv_scores = {"Overstocked": -8, "Normal": 0, "Low": -5}
    worker_scores = {"<50%": -10, "50-80%": -5, "Matches": 0}
    mgmt_scores = {"Evasive": -15, "Partially cooperative": -5, "Fully cooperative": 0}
    succ_scores = {"None": -8, "Informal": -3, "Formal": 0}
    rpt_scores = {"Unsatisfactory": -12, "Partial": -5, "Satisfactory": 0}
    bp_scores = {"Vague": -8, "Moderate": -3, "Clear and data-backed": 3}
    
    score_delta += cap_scores.get(dd_input.capacity_utilization, 0)
    score_delta += cond_scores.get(dd_input.plant_condition, 0)
    score_delta += inv_scores.get(dd_input.inventory_observation, 0)
    score_delta += worker_scores.get(dd_input.worker_presence, 0)
    score_delta += mgmt_scores.get(dd_input.management_cooperation, 0)
    score_delta += succ_scores.get(dd_input.succession_planning, 0)
    score_delta += rpt_scores.get(dd_input.rpt_explanation, 0)
    score_delta += bp_scores.get(dd_input.business_plan, 0)
    
    llm_analysis = {}
    if len(dd_input.additional_notes) > 10:
        prompt = f"""
        Extract risk or positive signals from this credit officer note.
        Return JSON with fields: risk_signals (array of strings), positive_signals (array of strings), suggested_score_delta (integer -10 to +10), rationale.
        Note: {dd_input.additional_notes}
        """
        llm_analysis = clean_json(call_llm(prompt))
        if isinstance(llm_analysis, dict):
            score_delta += llm_analysis.get('suggested_score_delta', 0)
    
    # Save to db
    case.dd_data = json.dumps({
        "inputs": dd_input.dict(),
        "score_delta": score_delta,
        "llm_analysis": llm_analysis
    })
    
    case.status = "Scored"
    db.commit()
    
    return {"status": "success", "total_dd_score_delta": score_delta, "llm_analysis": llm_analysis}
