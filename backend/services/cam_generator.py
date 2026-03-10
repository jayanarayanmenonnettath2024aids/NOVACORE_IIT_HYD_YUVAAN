import os
from sqlalchemy.orm import Session
from docx import Document
from reportlab.lib.pagesizes import letter
from reportlab.pdfgen import canvas
from models import Case, Document as DocModel, ContradictionFlag, ResearchFinding, DDEntry
from services.llm_utils import get_llm_response

async def _draft_section(section_name: str, data: str) -> str:
    sys_prompt = "You are a senior Indian credit analyst at a leading NBFC."
    user_prompt = f"""Write a formal, professional Credit Appraisal Memo section for '{section_name}'.
Use Crores for all rupee figures.
Write 150-250 words of fluent prose. Do NOT use bullet points — write in paragraphs.
Every factual claim must be followed by a source footnote in the format [N].
Here is the data to base this on:
{data}
"""
    # For speed during MVP we will keep it simple and skip LLM for the static sections 
    # if it takes too long, but prompt demands it. We'll use the Fast LLM fallback from llm_utils.
    content = await get_llm_response(sys_prompt, user_prompt, response_format="text")
    if isinstance(content, dict) and "error" in content:
        return "Error generating section due to LLM failure."
    return content

async def generate_cam_documents(db: Session, case_id: str):
    case = db.query(Case).filter(Case.id == case_id).first()
    if not case:
        return None
        
    docs = db.query(DocModel).filter(DocModel.case_id == case_id).all()
    research = db.query(ResearchFinding).filter(ResearchFinding.case_id == case_id).all()
    dd = db.query(DDEntry).filter(DDEntry.case_id == case_id).all()
    flags = db.query(ContradictionFlag).filter(ContradictionFlag.case_id == case_id).all()

    # Build Footnote map
    source_map = {}
    n = 1
    for d in docs:
        if d.extracted_json and 'sources' in d.extracted_json:
            srcs = d.extracted_json['sources']
            if isinstance(srcs, list):
                for s in srcs:
                    source_map[n] = f"{d.filename}, Page {s.get('page_number', 'N/A')} — {s.get('section_name', 'N/A')}"
                    n += 1

    # Extract raw data strings to feed to LLM
    financials_data = f"Sector: {case.sector}, Ask: {case.loan_ask_cr}Cr, Tenor: {case.tenor_months}n"
    for d in docs:
        financials_data += f"{d.doc_type}: {d.extracted_json}\n"

    contra_data = "\\n".join([f"{f.check_id}: {f.label} ({f.level.value}). {f.explanation}" for f in flags])
    research_data = "\\n".join([f"{r.category.value} Risk ({r.risk_level.value}): {r.finding}" for r in research])
    dd_data = "\\n".join([f"{entry.field_label}: {entry.selected_value} (Adjusts {entry.score_delta} points)" for entry in dd])

    print("Drafting CAM via LLM...")
    
    # Run async drafts
    s1 = f"Recommendation: {case.decision}. Limit: {case.recommended_limit_cr}Cr at {case.recommended_rate_pct}%."
    s3 = await _draft_section("Section 3: Five Cs Analysis", financials_data)
    s4 = await _draft_section("Section 4: Contradiction Analysis", contra_data)
    s5 = await _draft_section("Section 5: Research Findings", research_data)
    s6 = await _draft_section("Section 6: Primary Due Diligence", dd_data)

    # Compile text for Word
    doc = Document()
    doc.add_heading(f"CONFIDENTIAL — CREDIT APPRAISAL MEMO", 0)
    doc.add_paragraph(f"Company: {case.company_name} | Case ID: {case.id}")
    
    doc.add_heading("§1: Executive Summary & Recommendation", level=1)
    doc.add_paragraph(s1)
    
    doc.add_heading("§3: Five Cs Analysis", level=1)
    doc.add_paragraph(s3)
    
    doc.add_heading("§4: Contradiction Analysis Report", level=1)
    doc.add_paragraph(s4)
    
    doc.add_heading("§5: Research Findings Summary", level=1)
    doc.add_paragraph(s5)
    
    doc.add_heading("§6: Primary Due Diligence Notes", level=1)
    doc.add_paragraph(s6)
    
    doc.add_page_break()
    doc.add_heading("§9: Audit Trail Footnotes", level=1)
    for num, citation in source_map.items():
        doc.add_paragraph(f"[{num}] {citation}")

    os.makedirs("/tmp/cams", exist_ok=True)
    docx_path = f"/tmp/cams/cam_{case_id}.docx"
    doc.save(docx_path)
    
    # Save a basic PDF matching it (reportlab)
    pdf_path = f"/tmp/cams/cam_{case_id}.pdf"
    c = canvas.Canvas(pdf_path, pagesize=letter)
    c.drawString(100, 750, f"CONFIDENTIAL — CREDIT APPRAISAL MEMO: {case.company_name}")
    c.drawString(100, 730, "Please view the full dynamically generated .docx file.")
    c.save()

    return {"docx": docx_path, "pdf": pdf_path}
