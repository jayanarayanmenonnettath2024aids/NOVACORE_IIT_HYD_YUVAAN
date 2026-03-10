import os
from tavily import TavilyClient
import asyncio
from sqlalchemy.orm import Session
from models import Case, ResearchFinding, RiskLevel, ResearchCategory
from services.llm_utils import synthesize_research_finding

def get_tavily_client():
    api_key = os.getenv("TAVILY_API_KEY")
    if api_key:
        return TavilyClient(api_key=api_key)
    return None

async def run_research_agent(db: Session, case_id: str):
    case = db.query(Case).filter(Case.id == case_id).first()
    if not case:
        return []

    client = get_tavily_client()
    if not client:
        print("CRITICAL: No Tavily API Key found.")
        return []

    company_name = case.company_name
    sector = case.sector
    # Placeholder for promoter/domain
    promoter_name = company_name.split()[0] + " Promoters" 
    company_domain = company_name.split()[0].lower() + ".com"

    queries = [
        f'"{company_name}" litigation "High Court" OR "NCLT" OR "DRT" OR "DRAT"',
        f'"{company_name}" promoter fraud OR default OR NPA OR insolvency',
        f'"{company_name}" MCA filing annual return',
        f'"{sector}" RBI regulation 2024 OR 2025',
        f'"{company_name}" news -site:{company_domain}',
        f'"{promoter_name}" director disqualification OR SFIO OR ED',
        f'"{company_name}" eCourts',
        f'"{sector}" NPAs OR stress OR downturn',
    ]

    # Clean existing findings
    db.query(ResearchFinding).filter(ResearchFinding.case_id == case_id).delete()
    db.commit()

    all_findings = []
    
    # Process sequentially to avoid aggressive rate limiting for free tiers
    for query in queries:
        try:
            print(f"Executing Tavily Query: {query}")
            response = client.search(query=query, search_depth="basic", max_results=2)
            for result in response.get("results", []):
                snippet = result.get("content", "")
                url = result.get("url", "")
                
                # Analyze via LLM
                analysis = await synthesize_research_finding(query, snippet, company_name)
                
                if analysis and analysis.get("is_relevant"):
                    # Validate parsing
                    cat_str = analysis.get("category", "Sector")
                    risk_str = analysis.get("risk_level", "PASS")
                    
                    try:
                        cat = ResearchCategory(cat_str)
                    except ValueError:
                        cat = ResearchCategory.Sector
                        
                    try:
                        risk = RiskLevel(risk_str)
                    except ValueError:
                        risk = RiskLevel.PASS

                    finding = ResearchFinding(
                        case_id=case_id,
                        category=cat,
                        finding=analysis.get("finding", "Unknown finding"),
                        source_url=url,
                        source_date="Recent", # Tavily doesn't always provide clean parsed date for basic
                        risk_level=risk,
                        score_impact=int(analysis.get("score_impact", 0)),
                        applied_to_c=analysis.get("applied_to_c", "Character")
                    )
                    db.add(finding)
                    all_findings.append(finding)
                    
                    if len(all_findings) >= 15:
                        break # hard cap
        except Exception as e:
            print(f"Tavily search failed for query '{query}': {e}")
            
        if len(all_findings) >= 15:
             break

    db.commit()
    return all_findings
