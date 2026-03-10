import os
import sys
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from database import SessionLocal
from models import Case, ContradictionFlag, ResearchFinding, Document, CaseStatus, RiskLevel, ResearchCategory, DocType
from services.scoring_engine import compute_five_cs

def seed_data():
    db = SessionLocal()
    
    # 1. Create case
    case = Case(
        id="demo-apex-123",
        company_name="Apex Textiles Pvt. Ltd.",
        sector="Textile Manufacturing",
        loan_ask_cr=8.5,
        tenor_months=48,
        status=CaseStatus.Pending_DD
    )
    db.merge(case)
    db.commit()

    # Clear existing dependencies
    db.query(Document).filter(Document.case_id == case.id).delete()
    db.query(ContradictionFlag).filter(ContradictionFlag.case_id == case.id).delete()
    db.query(ResearchFinding).filter(ResearchFinding.case_id == case.id).delete()
    
    # 2. Seed Contradictions
    flags = [
        ContradictionFlag(case_id=case.id, check_id='CC-01', label='Revenue Inflation Risk', level=RiskLevel.CRITICAL, divergence_value='26.3%', score_impact=-30, explanation='GST-declared revenue diverges from bank credit inflows by 26.3%.', applied_to_c='Capacity', src_a_description='GSTR-1 — Outward: ₹38Cr', src_b_description='Bank Statement: ₹28Cr'),
        ContradictionFlag(case_id=case.id, check_id='CC-02', label='ITC Overclaim', level=RiskLevel.CRITICAL, divergence_value='18.0%', score_impact=-30, explanation='ITC claimed in GSTR-3B exceeds available.', applied_to_c='Character', src_a_description='GSTR-3B', src_b_description='GSTR-2A'),
        ContradictionFlag(case_id=case.id, check_id='CC-03', label='Earnings Quality Concern', level=RiskLevel.WARNING, divergence_value='PAT > 0 but CFO < 0', score_impact=-10, explanation='Positive PAT with negative Cash Flow from Operations', applied_to_c='Capacity', src_a_description='P&L — PAT', src_b_description='Cash Flow Statement — CFO'),
        ContradictionFlag(case_id=case.id, check_id='CC-04', label='Undisclosed Income Risk', level=RiskLevel.WARNING, divergence_value='22.2%', score_impact=-10, explanation='ITR and bank credits diverge.', applied_to_c='Character', src_a_description='Bank Statement', src_b_description='ITR-6'),
        ContradictionFlag(case_id=case.id, check_id='CC-05', label='Hidden Debt Risk', level=RiskLevel.PASS, divergence_value='3.1%', score_impact=0, explanation='Aligned', applied_to_c='Capital', src_a_description='Sanction Letters', src_b_description='Balance Sheet'),
        ContradictionFlag(case_id=case.id, check_id='CC-06', label='Corporate Governance Risk', level=RiskLevel.PASS, divergence_value='0%', score_impact=0, explanation='Consistent', applied_to_c='Character', src_a_description='Shareholding', src_b_description='Annual Report'),
        ContradictionFlag(case_id=case.id, check_id='CC-07', label='Potential Revenue Inflation', level=RiskLevel.WARNING, divergence_value='Asymmetric growth', score_impact=-10, explanation='Revenue grew faster than headcount/power proxy.', applied_to_c='Capacity', src_a_description='P&L Growth', src_b_description='Cost Growth')
    ]
    db.add_all(flags)

    # 3. Seed Research
    findings = [
        ResearchFinding(case_id=case.id, category=ResearchCategory.Legal, risk_level=RiskLevel.CRITICAL, score_impact=-20, finding="NCLT litigation by operational creditor Osho Chemicals.", source_url="https://nclt.gov.in/...", applied_to_c='Character'),
        ResearchFinding(case_id=case.id, category=ResearchCategory.Promoter, risk_level=RiskLevel.CRITICAL, score_impact=-25, finding="Promoter DIN disqualified by MCA.", source_url="https://mca.gov.in/...", applied_to_c='Character'),
        ResearchFinding(case_id=case.id, category=ResearchCategory.Regulatory, risk_level=RiskLevel.WARNING, score_impact=-10, finding="Ministry of Textiles restricted export subsidies.", source_url="https://goi.in/...", applied_to_c='Conditions'),
        ResearchFinding(case_id=case.id, category=ResearchCategory.Sector, risk_level=RiskLevel.WARNING, score_impact=-10, finding="CRISIL downgraded textile outlook to negative.", source_url="https://crisil.com/...", applied_to_c='Conditions'),
        ResearchFinding(case_id=case.id, category=ResearchCategory.Promoter, risk_level=RiskLevel.PASS, score_impact=0, finding="No wilful defaulter record on CIBIL Suit Form.", source_url="https://suit.cibil.com/...", applied_to_c='Character')
    ]
    db.add_all(findings)

    # 4. Seed documents (extracted json)
    ar = Document(case_id=case.id, filename="Apex_Annual_Report_FY24.pdf", doc_type=DocType.annual_report, extracted_json={'revenue_cr': 45.0, 'ebitda_cr': 6.66, 'pat_cr': 2.1, 'debt_equity_ratio': 1.8, 'current_ratio': 1.1, 'sources': [{'field_name': 'revenue_cr', 'page_number': 42, 'section_name': 'P&L'}]})
    fs = Document(case_id=case.id, filename="Apex_Financials.xlsx", doc_type=DocType.financial_statement, extracted_json={'dscr_3yr_avg': 1.42, 'ebitda_margin_pct': 14.8, 'net_worth_cr': 18.2, 'total_debt_cr': 32.7, 'sources': [{'field_name': 'dscr_3yr_avg', 'page_number': 1, 'section_name': 'Ratios'}]})
    db.add_all([ar, fs])
    db.commit()

    # 5. Compute base score to save
    compute_five_cs(db, case.id)
    
    print(f"Demo case seeded. Case ID: {case.id}")
    db.close()

if __name__ == "__main__":
    seed_data()
