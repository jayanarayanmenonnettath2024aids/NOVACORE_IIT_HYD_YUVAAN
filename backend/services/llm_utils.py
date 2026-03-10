import os
import json
import asyncio
from openai import AsyncOpenAI
from tavily import TavilyClient

# Initialize OpenAI Client (Load balancer over GROQ/GEMINI/OPENAI if needed)
# Using standard openai SDK. Since we want a load balancer, we can configure base_url if needed.
# For simplicity and reliability as requested: fallback logic is implemented here.

async def get_llm_response(system_prompt: str, user_prompt: str, response_format="json_object"):
    """
    Load balancing / Fallback LLM Caller.
    Tries GROQ -> GEMINI -> OPENAI
    """
    groq_key = os.getenv("GROQ_API_KEY")
    gemini_key = os.getenv("GEMINI_API_KEY")
    openai_key = os.getenv("OPENAI_API_KEY")

    clients = []
    
    # 1. Groq (Fastest)
    if groq_key:
        clients.append({
            "client": AsyncOpenAI(api_key=groq_key, base_url="https://api.groq.com/openai/v1"),
            "model": "llama-3.3-70b-versatile"
        })
    # 2. Gemini
    if gemini_key:
        clients.append({
            "client": AsyncOpenAI(api_key=gemini_key, base_url="https://generativelanguage.googleapis.com/v1beta/openai/"),
            "model": "gemini-2.5-flash"
        })
    # 3. OpenAI
    if openai_key:
        clients.append({
            "client": AsyncOpenAI(api_key=openai_key),
            "model": "gpt-4o"
        })

    last_error = None
    for config in clients:
        try:
            client = config["client"]
            model = config["model"]
            response = await client.chat.completions.create(
                model=model,
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_prompt}
                ],
                response_format={"type": "json_object"} if response_format == "json_object" else None,
                temperature=0.1
            )
            content = response.choices[0].message.content
            if response_format == "json_object":
                # Ensure it's parseable JSON
                return json.loads(content)
            return content
        except Exception as e:
            last_error = e
            print(f"[{model}] LLM Call Failed: {e}. Trying next...")
            continue
            
    if last_error:
         # Failsafe mock data if all APIs fail during hackathon demo
         print("CRITICAL: All LLMs failed. Returning mock extraction.")
         return {"error": "All LLMs failed", "details": str(last_error)}

# ==========================================
# EXTRACTION PROMPTS PER DOC TYPE
# ==========================================

DOC_PROMPTS = {
    "annual_report": '''Extract structured data from this annual report. Return ONLY valid JSON, no preamble, no markdown. 
Extract: {revenue_cr: float, ebitda_cr: float, pat_cr: float, total_debt_cr: float, equity_cr: float, debt_equity_ratio: float, current_ratio: float, contingent_liabilities_cr: float, auditor_remarks: string, related_party_transactions_summary: string, key_risks_verbatim: string, year: int}
Include field: sources (list of {field_name: str, page_number: int, section_name: str}) for every extracted value. Use Crores for monetary units.''',

    "financial_statement": '''Extract structured data from this financial statement. Return ONLY valid JSON.
Extract: {dscr_3yr_avg: float, icr: float, revenue_cagr_3yr_pct: float, ebitda_margin_pct: float, pat_margin_pct: float, cfo_yr1: float, cfo_yr2: float, cfo_yr3: float, total_debt_cr: float, net_worth_cr: float, current_ratio: float, quick_ratio: float, revenue_growth_pct: float}
Include field: sources. Use Crores.''',

    "gst_gstr1": '''Extract structured data from this GSTR-1. Return ONLY valid JSON.
Extract: {total_outward_taxable_supply_cr: float, filing_period: string, taxpayer_name: string, gstin: string}. Include field: sources.''',

    "gst_gstr3b": '''Extract structured data from this GSTR-3B. Return ONLY valid JSON.
Extract: {total_itc_claimed_cr: float, total_outward_taxable_cr: float, filing_period: string, gstin: string}. Include field: sources.''',

    "gst_gstr2a": '''Extract structured data from this GSTR-2A. Return ONLY valid JSON.
Extract: {total_itc_available_cr: float, filing_period: string, gstin: string}. Include field: sources.''',

    "bank_statement": '''Extract structured data from this bank statement. Return ONLY valid JSON.
Extract: {total_credits_cr: float, total_debits_cr: float, average_monthly_balance_cr: float, period_months: int, bank_name: string, account_number_last4: string}. Include field: sources.''',

    "itr": '''Extract structured data from this Income Tax Return (ITR). Return ONLY valid JSON.
Extract: {turnover_cr: float, net_profit_cr: float, ay_year: string, company_name: string, pan: string}. Include field: sources.''',

    "legal_notice": '''Extract structured data from this legal notice. Return ONLY valid JSON.
Extract: {case_type: string, court_name: string, amount_in_dispute_cr: float, current_status: string, petitioner: string, respondent: string, date_of_notice: string}. Include field: sources.''',

    "rating_report": '''Extract structured data from this credit rating report. Return ONLY valid JSON.
Extract: {rating_grade: string, outlook: string, rating_agency: string, previous_rating: string, positive_factors_list: list[string], negative_factors_list: list[string], date_of_rating: string}. Include field: sources.''',

    "sanction_letter": '''Extract structured data from this loan sanction letter. Return ONLY valid JSON.
Extract: {sanctioned_amount_cr: float, lender_name: string, interest_rate_pct: float, security_description: string, sanction_date: string}. Include field: sources.''',

    "shareholding": '''Extract structured data from this shareholding pattern document. Return ONLY valid JSON.
Extract: {promoter_holding_pct: float, promoter_pledge_pct: float, public_holding_pct: float, fii_holding_pct: float, dii_holding_pct: float, as_of_date: string}. Include field: sources.'''
}

async def extract_document_entities(raw_text: str, doc_type: str) -> dict:
    """Invokes LLM to extract JSON from raw document text."""
    if not raw_text or len(raw_text.strip()) < 10:
        return {}
        
    prompt = DOC_PROMPTS.get(doc_type)
    if not prompt:
        # Generic fallback
        prompt = "Extract key financial and risk entities from this document as valid JSON."
        
    system_instruction = (
        "You are a senior Indian credit analyst. Return ONLY valid JSON, no preamble, no markdown. "
        "Always use Crores as the monetary unit. Convert Lakhs automatically (divide by 100). "
        "Recognize both Ind AS and AS formatted financial statements. "
        "CIBIL Commercial scores are on a 1-10 scale. "
    ) + prompt

    user_payload = f"Document Text:\n\n{raw_text[:30000]}" # Cap context size to prevent token limits

    extracted = await get_llm_response(system_instruction, user_payload)
    return extracted

async def synthesize_research_finding(query: str, snippet: str, company_name: str) -> dict:
    """Uses LLM to evaluate a web search snippet for credit risk relevance."""
    system = "You are an Indian credit risk analyst reviewing web research. Return ONLY valid JSON."
    user = f"""Analyze this search result snippet for credit risk relevance to company '{company_name}'.
Return: {{
  "is_relevant": bool,
  "category": "Legal"|"Promoter"|"Regulatory"|"Sector",
  "finding": str (one clear sentence summary),
  "risk_level": "CRITICAL"|"WARNING"|"PASS",
  "score_impact": int (negative integer, range -20 to 0),
  "applied_to_c": "Character"|"Capacity"|"Conditions"
}}
Snippet: {snippet}"""
    
    return await get_llm_response(system, user)
