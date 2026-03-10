from sqlalchemy.orm import Session
from models import Document, ContradictionFlag, RiskLevel

def get_extracted_docs(db: Session, case_id: str) -> dict:
    docs = db.query(Document).filter(Document.case_id == case_id).all()
    # Map by doc_type. Assumes latest upload overwrites for same doctype for simplicity.
    doc_map = {}
    for doc in docs:
        if doc.extracted_json:
            doc_map[doc.doc_type] = doc.extracted_json
    return doc_map

def run_contradictions(db: Session, case_id: str) -> list[dict]:
    docs = get_extracted_docs(db, case_id)
    
    # We create raw dicts for flags and append them
    flags_data = []

    # Safe getters
    def get_val(doctype: str, key: str, default=0.0):
        return docs.get(doctype, {}).get(key, default)

    # CC-01: GST Revenue vs Bank Credits
    gstr1_revenue = get_val("gst_gstr1", "total_outward_taxable_supply_cr", None)
    bank_credits = get_val("bank_statement", "total_credits_cr", None)
    
    if gstr1_revenue is not None and bank_credits is not None and gstr1_revenue > 0:
        divergence = abs(gstr1_revenue - bank_credits) / gstr1_revenue * 100
        level = RiskLevel.CRITICAL if divergence > 30 else RiskLevel.WARNING if divergence > 15 else RiskLevel.PASS
        flags_data.append({
            "check_id": "CC-01", "label": "Revenue Inflation Risk", "level": level,
            "src_a_description": f"GSTR-1 — Outward Taxable Supply: ₹{gstr1_revenue:.2f} Cr",
            "src_b_description": f"Bank Statement — Total Credits: ₹{bank_credits:.2f} Cr",
            "divergence_value": f"{divergence:.1f}%",
            "score_impact": -30 if level == RiskLevel.CRITICAL else -10 if level == RiskLevel.WARNING else 0,
            "applied_to_c": "Capacity",
            "explanation": f"GST-declared revenue diverges from bank credit inflows by {divergence:.1f}%. {'Exceeds CRITICAL threshold of 30%.' if divergence>30 else 'Exceeds WARNING threshold of 15%.' if divergence>15 else 'Within acceptable range.'}"
        })

    # CC-02: GSTR-2A vs GSTR-3B ITC
    itc_claimed = get_val("gst_gstr3b", "total_itc_claimed_cr", None)
    itc_available = get_val("gst_gstr2a", "total_itc_available_cr", None)
    
    if itc_claimed is not None and itc_available is not None:
        overclaim_pct = (itc_claimed - itc_available) / itc_available * 100 if itc_available > 0 else 0
        level = RiskLevel.CRITICAL if overclaim_pct > 10 else RiskLevel.WARNING if overclaim_pct > 5 else RiskLevel.PASS
        flags_data.append({
            "check_id": "CC-02", "label": "ITC Overclaim / Circular Trading Signal", "level": level,
            "src_a_description": f"GSTR-3B — ITC Claimed: ₹{itc_claimed:.2f} Cr",
            "src_b_description": f"GSTR-2A — ITC Available: ₹{itc_available:.2f} Cr",
            "divergence_value": f"{overclaim_pct:.1f}% overclaim",
            "score_impact": -30 if level == RiskLevel.CRITICAL else -10 if level == RiskLevel.WARNING else 0,
            "applied_to_c": "Character",
            "explanation": f"ITC claimed in GSTR-3B exceeds GSTR-2A auto-populated availability by {overclaim_pct:.1f}%. This is the most common GST fraud indicator in Indian mid-market lending."
        })

    # CC-03: PAT vs CFO
    pat = get_val("financial_statement", "pat_cr", None)
    cfo = get_val("financial_statement", "cfo_yr1", None)
    if pat is not None and cfo is not None:
        level = RiskLevel.WARNING if pat > 0 and cfo < 0 else RiskLevel.PASS
        flags_data.append({
            "check_id": "CC-03", "label": "Earnings Quality Concern", "level": level,
            "src_a_description": f"P&L — PAT: ₹{pat:.2f} Cr",
            "src_b_description": f"Cash Flow Statement — CFO: ₹{cfo:.2f} Cr",
            "divergence_value": "PAT > 0 but CFO < 0" if level == RiskLevel.WARNING else "Aligned",
            "score_impact": -10 if level == RiskLevel.WARNING else 0,
            "applied_to_c": "Capacity",
            "explanation": "Positive PAT with negative Cash Flow from Operations indicates aggressive accrual accounting or receivables inflation." if level == RiskLevel.WARNING else "Earnings quality is cash-backed."
        })

    # CC-04: Bank Credits vs ITR Turnover
    itr_turnover = get_val("itr", "turnover_cr", None)
    if itr_turnover is not None and bank_credits is not None and itr_turnover > 0:
        divergence2 = abs(itr_turnover - bank_credits) / itr_turnover * 100
        level = RiskLevel.WARNING if divergence2 > 20 else RiskLevel.PASS
        flags_data.append({
            "check_id": "CC-04", "label": "Undisclosed Income Risk", "level": level,
            "src_a_description": f"Bank Statement — Adjusted Credits: ₹{bank_credits:.2f} Cr",
            "src_b_description": f"ITR-6 — Schedule BP Turnover: ₹{itr_turnover:.2f} Cr",
            "divergence_value": f"{divergence2:.1f}%",
            "score_impact": -10 if level == RiskLevel.WARNING else 0,
            "applied_to_c": "Character",
            "explanation": f"ITR-declared turnover and bank credits diverge by {divergence2:.1f}%. Possible cash transactions outside banking system."
        })

    # CC-05: Sanction Letters vs Balance Sheet Borrowings
    sanction_total = get_val("sanction_letter", "sanctioned_amount_cr", None)
    bs_borrowings = get_val("financial_statement", "total_debt_cr", None)
    if sanction_total is not None and bs_borrowings is not None and bs_borrowings > 0:
        gap_pct = abs(bs_borrowings - sanction_total) / bs_borrowings * 100
        level = RiskLevel.WARNING if gap_pct > 10 else RiskLevel.PASS
        flags_data.append({
            "check_id": "CC-05", "label": "Hidden Debt Risk", "level": level,
            "src_a_description": f"Sanction Letters Total: ₹{sanction_total:.2f} Cr",
            "src_b_description": f"Balance Sheet — Borrowings: ₹{bs_borrowings:.2f} Cr",
            "divergence_value": f"{gap_pct:.1f}% gap",
            "score_impact": -10 if level == RiskLevel.WARNING else 0,
            "applied_to_c": "Capital",
            "explanation": f"Unexplained gap of {gap_pct:.1f}% between collected sanction letters and balance sheet borrowings."
        })

    # CC-06: Shareholding vs MCA
    sh_promoter = get_val("shareholding", "promoter_holding_pct", None)
    ar_promoter = get_val("annual_report", "promoter_holding_pct", None)
    if sh_promoter is not None and ar_promoter is not None:
        discrepancy = abs(sh_promoter - ar_promoter)
        level = RiskLevel.CRITICAL if discrepancy > 0.1 else RiskLevel.PASS
        flags_data.append({
            "check_id": "CC-06", "label": "Corporate Governance Risk", "level": level,
            "src_a_description": f"Shareholding Pattern — Promoter: {sh_promoter:.1f}%",
            "src_b_description": f"Annual Report — Promoter: {ar_promoter:.1f}%",
            "divergence_value": f"{discrepancy:.1f}% discrepancy",
            "score_impact": -30 if level == RiskLevel.CRITICAL else 0,
            "applied_to_c": "Character",
            "explanation": "Promoter shareholding inconsistency between official filings indicates governance risk." if discrepancy > 0 else "Shareholding consistency confirmed."
        })

    # CC-07: Revenue growth vs Employee/Power cost
    rev_growth = get_val("financial_statement", "revenue_growth_pct", None)
    emp_growth = get_val("annual_report", "employee_cost_growth_pct", None)
    if rev_growth is not None and emp_growth is not None:
        level = RiskLevel.WARNING if rev_growth > 40 and emp_growth < 5 else RiskLevel.PASS
        flags_data.append({
            "check_id": "CC-07", "label": "Potential Revenue Inflation", "level": level,
            "src_a_description": f"P&L — Revenue Growth YoY: {rev_growth:.1f}%",
            "src_b_description": f"P&L — Employee Cost Growth: {emp_growth:.1f}%",
            "divergence_value": "Asymmetric growth" if level == RiskLevel.WARNING else "Symmetric",
            "score_impact": -10 if level == RiskLevel.WARNING else 0,
            "applied_to_c": "Capacity",
            "explanation": "Revenue grew significantly faster than operational headcount and cost proxies — inconsistent with genuine volume growth." if level == RiskLevel.WARNING else "Cost and revenue growth are symmetric."
        })

    # Flush DB and rewrite
    db.query(ContradictionFlag).filter(ContradictionFlag.case_id == case_id).delete()
    
    db_flags = []
    for f in flags_data:
        flag_orm = ContradictionFlag(case_id=case_id, **f)
        db.add(flag_orm)
        db_flags.append(f)
        
    db.commit()
    return db_flags
