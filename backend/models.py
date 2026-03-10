from sqlalchemy import Column, String, Integer, Float, DateTime, ForeignKey, Enum as SQLEnum, JSON, Boolean
from sqlalchemy.orm import relationship
import enum
import uuid
from datetime import datetime
from database import Base

def generate_uuid():
    return str(uuid.uuid4())

class CaseStatus(str, enum.Enum):
    Ingesting = "Ingesting"
    Researching = "Researching"
    Pending_DD = "Pending DD"
    Scored = "Scored"
    CAM_Ready = "CAM Ready"

class DocType(str, enum.Enum):
    annual_report = "annual_report"
    financial_statement = "financial_statement"
    gst_gstr1 = "gst_gstr1"
    gst_gstr3b = "gst_gstr3b"
    gst_gstr2a = "gst_gstr2a"
    bank_statement = "bank_statement"
    itr = "itr"
    legal_notice = "legal_notice"
    rating_report = "rating_report"
    board_minutes = "board_minutes"
    shareholding = "shareholding"
    sanction_letter = "sanction_letter"
    other = "other"

class RiskLevel(str, enum.Enum):
    CRITICAL = "CRITICAL"
    WARNING = "WARNING"
    PASS = "PASS"

class ResearchCategory(str, enum.Enum):
    Legal = "Legal"
    Promoter = "Promoter"
    Regulatory = "Regulatory"
    Sector = "Sector"

class AuditEventType(str, enum.Enum):
    document_ingested = "document_ingested"
    extraction_complete = "extraction_complete"
    contradiction_check = "contradiction_check"
    research_query = "research_query"
    dd_field_updated = "dd_field_updated"
    score_computed = "score_computed"
    cam_generated = "cam_generated"

class Case(Base):
    __tablename__ = "cases"

    id = Column(String, primary_key=True, default=generate_uuid)
    company_name = Column(String, nullable=False)
    sector = Column(String, nullable=False)
    loan_ask_cr = Column(Float, nullable=False)
    tenor_months = Column(Integer, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    status = Column(SQLEnum(CaseStatus), default=CaseStatus.Ingesting)
    
    base_score = Column(Integer, default=0)
    dd_penalty = Column(Integer, default=0)
    final_score = Column(Integer, default=0)
    
    decision = Column(String, nullable=True)
    recommended_limit_cr = Column(Float, nullable=True)
    recommended_rate_pct = Column(Float, nullable=True)

    documents = relationship("Document", back_populates="case", cascade="all, delete-orphan")
    contradictions = relationship("ContradictionFlag", back_populates="case", cascade="all, delete-orphan")
    research_findings = relationship("ResearchFinding", back_populates="case", cascade="all, delete-orphan")
    dd_entries = relationship("DDEntry", back_populates="case", cascade="all, delete-orphan")
    audit_logs = relationship("AuditLog", back_populates="case", cascade="all, delete-orphan")

class Document(Base):
    __tablename__ = "documents"

    id = Column(String, primary_key=True, default=generate_uuid)
    case_id = Column(String, ForeignKey("cases.id"))
    filename = Column(String, nullable=False)
    doc_type = Column(SQLEnum(DocType), nullable=False)
    upload_time = Column(DateTime, default=datetime.utcnow)
    pages_processed = Column(Integer, default=0)
    raw_text = Column(String, nullable=True)
    extracted_json = Column(JSON, nullable=True)

    case = relationship("Case", back_populates="documents")

class ContradictionFlag(Base):
    __tablename__ = "contradiction_flags"

    id = Column(String, primary_key=True, default=generate_uuid)
    case_id = Column(String, ForeignKey("cases.id"))
    check_id = Column(String, nullable=False) # CC-01 to CC-07
    label = Column(String, nullable=False)
    level = Column(SQLEnum(RiskLevel), nullable=False)
    src_a_description = Column(String, nullable=True)
    src_b_description = Column(String, nullable=True)
    divergence_value = Column(String, nullable=True)
    score_impact = Column(Integer, default=0)
    applied_to_c = Column(String, nullable=True) # e.g. 'Character', 'Capacity'
    explanation = Column(String, nullable=True)

    case = relationship("Case", back_populates="contradictions")

class ResearchFinding(Base):
    __tablename__ = "research_findings"

    id = Column(String, primary_key=True, default=generate_uuid)
    case_id = Column(String, ForeignKey("cases.id"))
    category = Column(SQLEnum(ResearchCategory), nullable=False)
    finding = Column(String, nullable=False)
    source_url = Column(String, nullable=True)
    source_date = Column(String, nullable=True)
    risk_level = Column(SQLEnum(RiskLevel), nullable=False)
    score_impact = Column(Integer, default=0)
    applied_to_c = Column(String, nullable=True)

    case = relationship("Case", back_populates="research_findings")

class DDEntry(Base):
    __tablename__ = "dd_entries"

    id = Column(String, primary_key=True, default=generate_uuid)
    case_id = Column(String, ForeignKey("cases.id"))
    field_key = Column(String, nullable=False)
    field_label = Column(String, nullable=False)
    selected_value = Column(String, nullable=False)
    score_delta = Column(Integer, default=0)
    officer_note = Column(String, nullable=True)
    timestamp = Column(DateTime, default=datetime.utcnow)

    case = relationship("Case", back_populates="dd_entries")

class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(String, primary_key=True, default=generate_uuid)
    case_id = Column(String, ForeignKey("cases.id"))
    event_type = Column(SQLEnum(AuditEventType), nullable=False)
    description = Column(String, nullable=False)
    metadata_json = Column(JSON, nullable=True)
    timestamp = Column(DateTime, default=datetime.utcnow)

    case = relationship("Case", back_populates="audit_logs")
