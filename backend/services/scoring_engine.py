from sqlalchemy.orm import Session
from models import Case, Document, ContradictionFlag, ResearchFinding, DDEntry, RiskLevel

def compute_five_cs(db: Session, case_id: str):
    case = db.query(Case).filter(Case.id == case_id).first()
    if not case:
        return None
        
    documents = db.query(Document).filter(Document.case_id == case_id).all()
    research = db.query(ResearchFinding).filter(ResearchFinding.case_id == case_id).all()
    dd = db.query(DDEntry).filter(DDEntry.case_id == case_id).all()
    flags = db.query(ContradictionFlag).filter(ContradictionFlag.case_id == case_id).all()

    # Merge all extractions
    ext = {}
    for doc in documents:
        if doc.extracted_json:
            ext.update(doc.extracted_json)

    scores = {}

    # CHARACTER (max 200)
    char = 0
    char_research_deduct = sum(abs(r.score_impact) for r in research if r.applied_to_c == 'Character')
    char += max(0, 60 - char_research_deduct)
    
    legal_findings = [r for r in research if r.category == 'Legal']
    char += max(0, 50 - len([r for r in legal_findings if r.risk_level == RiskLevel.CRITICAL]) * 25 - len([r for r in legal_findings if r.risk_level == RiskLevel.WARNING]) * 10)
    
    cibil = ext.get('cibil_score', 7.0)
    char += int((cibil / 10.0) * 50)
    
    mgmt_keys = ['mgmt', 'succession', 'bizplan']
    mgmt_dd_delta = sum(e.score_delta for e in dd if e.field_key in mgmt_keys)
    char += max(0, min(40, 30 + mgmt_dd_delta))
    scores['Character'] = {'score': char, 'max': 200}

    # CAPACITY (max 250)
    cap = 0
    dscr = ext.get('dscr_3yr_avg', 1.0)
    cap += min(70, int((min(dscr, 2.5) / 2.5) * 70))
    revenue_cagr = ext.get('revenue_cagr_3yr_pct', 0)
    cap += min(50, int((min(revenue_cagr, 25.0) / 25.0) * 50))
    ebitda_margin = ext.get('ebitda_margin_pct', 0)
    cap += min(50, int((min(ebitda_margin, 25.0) / 25.0) * 50))
    cfo = ext.get('cfo_yr1', 0)
    cap += 50 if cfo > 0 else 20
    
    cap_util_dd = next((e.score_delta for e in dd if e.field_key == 'capacity'), 0)
    cap += max(0, min(30, 22 + cap_util_dd))
    scores['Capacity'] = {'score': cap, 'max': 250}

    # CAPITAL (max 200)
    capital = 0
    de_ratio = ext.get('debt_equity_ratio', 3.0)
    capital += max(0, min(70, int((1 - min(de_ratio, 5.0) / 5.0) * 70)))
    net_worth = ext.get('net_worth_cr', 0)
    capital += min(60, int((min(net_worth, 50.0) / 50.0) * 60))
    capital += 30  # promoter contribution default mid
    capital += 20  # TNW trend default
    scores['Capital'] = {'score': capital, 'max': 200}

    # COLLATERAL (max 200)
    collateral = 0
    collateral += 64   # security coverage default
    collateral += 42   # liquidity
    collateral += 22   # valuation
    collateral += 20   # encumbrance
    scores['Collateral'] = {'score': collateral, 'max': 200}

    # CONDITIONS (max 150)
    cond = 0
    sector_research_deduct = sum(abs(r.score_impact) for r in research if r.applied_to_c == 'Conditions')
    cond += max(0, 60 - sector_research_deduct)
    cond += 32   # regulatory environment
    cond += 24   # macro
    scores['Conditions'] = {'score': cond, 'max': 150}

    base_score = sum(v['score'] for v in scores.values())

    # Apply contradiction penalties
    contra_penalty = sum(abs(f.score_impact) for f in flags if f.level in (RiskLevel.CRITICAL, RiskLevel.WARNING))

    # Apply DD deltas for site visit fields
    site_keys = ['plant', 'inventory', 'workers', 'rpt']
    dd_penalty = sum(e.score_delta for e in dd if e.field_key in site_keys)
    # also add mgmt keys and capacity since dd_penalty represents all
    all_dd_deltas = sum(e.score_delta for e in dd)

    final_score = max(0, min(1000, base_score - contra_penalty + all_dd_deltas))

    # Decision logic
    loan_ask = case.loan_ask_cr
    if final_score >= 700:
        decision = 'APPROVE'
        rate = 13.5
        limit = loan_ask
    elif final_score >= 550:
        decision = 'CONDITIONAL APPROVE'
        rate = 15.5
        limit = round(loan_ask * final_score / 1000.0, 1)
    elif final_score >= 400:
        decision = 'REFER TO CREDIT COMMITTEE'
        rate = 18.0
        limit = 0.0
    else:
        decision = 'DECLINE'
        rate = 0.0
        limit = 0.0

    # Persist
    case.base_score = base_score
    case.dd_penalty = all_dd_deltas
    case.final_score = final_score
    case.decision = decision
    case.recommended_limit_cr = limit
    case.recommended_rate_pct = rate
    db.commit()
    
    return {
        'five_cs': scores,
        'base_score': base_score,
        'contradiction_penalty': -contra_penalty,
        'dd_penalty': all_dd_deltas,
        'final_score': final_score,
        'decision': decision,
        'recommended_limit_cr': limit,
        'recommended_rate_pct': rate,
    }
