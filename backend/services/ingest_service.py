import pdfplumber
import pytesseract
from pdf2image import convert_from_path
import pandas as pd
import os
import shutil
import uuid

def extract_with_pdfplumber(filepath: str) -> str:
    text = ""
    try:
        with pdfplumber.open(filepath) as pdf:
            for page in pdf.pages:
                extracted = page.extract_text()
                if extracted:
                    text += extracted + "\n"
    except Exception as e:
        print(f"pdfplumber failed: {e}")
    return text

def extract_with_ocr(filepath: str) -> str:
    text = ""
    try:
        print(f"Running OCR fallback on {filepath}...")
        # Note: requires poppler and tesseract installed on OS
        images = convert_from_path(filepath, dpi=200)
        for i, image in enumerate(images):
            # Using pytesseract OCR
            t = pytesseract.image_to_string(image)
            text += f"--- PAGE {i+1} ---\n{t}\n"
    except Exception as e:
        print(f"OCR failed: {e}")
    return text

def extract_tabular(filepath: str) -> str:
    text = ""
    try:
        if filepath.endswith('.csv'):
            df = pd.read_csv(filepath)
        else:
            df = pd.read_excel(filepath)
        text = df.to_markdown()
    except Exception as e:
        print(f"Pandas tabular extraction failed: {e}")
    return text

def extract_text(filepath: str, doc_type: str) -> str:
    """
    Step 1 Text Extraction pipeline.
    """
    if filepath.endswith(('.xlsx', '.xls', '.csv')):
        return extract_tabular(filepath)
        
    if filepath.lower().endswith('.pdf'):
        text = extract_with_pdfplumber(filepath)
        # If text < 200 chars (scanned PDF), fall back to OCR
        if len(text.strip()) < 200:
            text = extract_with_ocr(filepath)
        return text

    # Fallback for plain text files
    try:
        with open(filepath, 'r', encoding='utf-8') as f:
            return f.read()
    except:
        return ""

async def save_uploaded_file(upload_file) -> str:
    # Save file to local tmp
    os.makedirs("/tmp/intellicredit_uploads", exist_ok=True)
    filepath = f"/tmp/intellicredit_uploads/{uuid.uuid4()}_{upload_file.filename}"
    with open(filepath, "wb") as buffer:
        content = await upload_file.read()
        buffer.write(content)
    return filepath
