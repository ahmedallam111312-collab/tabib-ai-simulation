from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional, Dict, Any
import uuid
import base64
from fastapi import UploadFile, File

from memory import PatientMemory
from extractor import extractor
from diagnostics import diagnostics

app = FastAPI(title="Medical Diagnosis API", version="2.0")

# CORS Configuration
origins = ["*"]  # Restrict in production
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Session Storage
SESSIONS = {}

# ═══════════════════════════════════════════════════════════
# REQUEST/RESPONSE MODELS
# ═══════════════════════════════════════════════════════════

class LabResult(BaseModel):
    name: str
    value: str
    ref_range: str

class ChatRequest(BaseModel):
    session_id: Optional[str] = None
    message: str
    language: str = "English"
    vitals: Optional[Dict[str, str]] = None
    labs: Optional[List[LabResult]] = None

class DiagnosisData(BaseModel):
    """Enhanced diagnosis response structure"""
    name_english: str
    icd11_code: Optional[str] = None
    confidence: float
    evidence: Optional[List[str]] = None
    differential_considered: Optional[List[Dict[str, str]]] = None
    thought_process: Optional[str] = None
    management: Optional[Dict[str, Any]] = None
    red_flags_to_monitor: Optional[List[str]] = None

class TestRequest(BaseModel):
    """Individual test recommendation"""
    name: str
    rationale: Optional[str] = None

class ChatResponse(BaseModel):
    session_id: str
    reply: str
    status: str  # "ask_question", "request_tests", "diagnosis_ready", "error"
    
    # Symptom tracking
    confirmed_symptoms: List[str]
    negated_symptoms: List[str]
    
    # Diagnostic reasoning (when requesting tests)
    clinical_impression: Optional[str] = None
    differential_diagnosis: Optional[List[Dict[str, str]]] = None
    urgency: Optional[str] = None  # "STAT" or "Routine"
    
    # Test requests
    requested_tests: Optional[List[TestRequest]] = None
    
    # Final diagnosis
    diagnosis_data: Optional[Dict[str, Any]] = None

# ═══════════════════════════════════════════════════════════
# ENDPOINTS
# ═══════════════════════════════════════════════════════════

@app.get("/")
def health_check():
    return {
        "status": "online",
        "version": "2.0",
        "features": ["symptom_extraction", "differential_diagnosis", "lab_interpretation", "clinical_reasoning"]
    }
@app.post("/scan-lab")
async def scan_lab_report(file: UploadFile = File(...)):
    """
    Receives an image, uses AI Vision to extract text, and returns structured data.
    """
    try:
        # 1. Read the file
        contents = await file.read()
        
        # 2. Convert to Base64 for the AI
        base64_image = base64.b64encode(contents).decode("utf-8")
        
        # 3. Ask AI to read it
        from ai_engine import ai_engine # Import inside to avoid circular deps
        extracted_labs = ai_engine.analyze_image(base64_image)
        
        return {"status": "success", "labs": extracted_labs}
        
    except Exception as e:
        print(f"Upload Error: {e}")
        return {"status": "error", "message": str(e), "labs": []}
        
@app.post("/chat", response_model=ChatResponse)
def chat_endpoint(req: ChatRequest):
    """
    Main clinical consultation endpoint
    """
    
    # ─────────────────────────────────────────────────────
    # 1. SESSION MANAGEMENT
    # ─────────────────────────────────────────────────────
    session_id = req.session_id or str(uuid.uuid4())
    if session_id not in SESSIONS:
        SESSIONS[session_id] = PatientMemory()
    memory = SESSIONS[session_id]
    
    # ─────────────────────────────────────────────────────
    # 2. LOG PATIENT INPUT
    # ─────────────────────────────────────────────────────
    memory.history.append({"role": "user", "content": req.message})
    print(f"\n{'='*60}")
    print(f"👤 PATIENT: {req.message}")
    if req.vitals:
        print(f"🩺 VITALS PROVIDED: {req.vitals}")
    if req.labs:
        print(f"🧪 LAB RESULTS PROVIDED:")
        for lab in req.labs:
            print(f"   - {lab.name}: {lab.value} (Ref: {lab.ref_range})")
    print(f"{'='*60}\n")
    
    # ─────────────────────────────────────────────────────
    # 3. EXTRACT SYMPTOMS (NLP Processing)
    # ─────────────────────────────────────────────────────
    extraction_data = extractor.process_input(
        req.message,
        memory.confirmed,
        memory.last_question
    )
    
    memory.update_symptoms(
        extraction_data.get('new_symptoms_english', []),
        extraction_data.get('negated_symptoms_english', []),
        extraction_data.get('remove_symptoms', [])
    )
    
    print(f"✅ Symptoms Confirmed: {memory.confirmed}")
    print(f"❌ Symptoms Negated: {memory.negated}")
    
    # ─────────────────────────────────────────────────────
    # 4. CLINICAL REASONING (AI Doctor Consult)
    # ─────────────────────────────────────────────────────
    decision = diagnostics.consult(
        history_str=memory.get_history_str(),
        confirmed_symptoms=memory.confirmed,
        negated_symptoms=memory.negated,
        language=req.language,
        vitals=req.vitals,
        labs=req.labs
    )
    
    # ─────────────────────────────────────────────────────
    # 5. BUILD RESPONSE
    # ─────────────────────────────────────────────────────
    response_data = {
        "session_id": session_id,
        "confirmed_symptoms": list(memory.confirmed),
        "negated_symptoms": list(memory.negated),
        "status": decision.get("status", "error"),
        "reply": "",
        "clinical_impression": None,
        "differential_diagnosis": None,
        "urgency": None,
        "requested_tests": None,
        "diagnosis_data": None
    }
    
    # ─────────────────────────────────────────────────────
    # 6. HANDLE DIFFERENT CLINICAL SCENARIOS
    # ─────────────────────────────────────────────────────
    
    if decision.get("status") == "ask_question":
        # ═══ SCENARIO A: Need More History ═══
        question = decision.get('reply_text', "Tell me more about your symptoms.")
        memory.last_question = question
        response_data["reply"] = question
        
        # Include clinical reasoning if provided
        if "reasoning" in decision:
            response_data["clinical_impression"] = decision["reasoning"]
        if "current_differential" in decision:
            response_data["differential_diagnosis"] = [
                {"condition": cond, "likelihood": "Unknown"} 
                for cond in decision["current_differential"]
            ]
    
    elif decision.get("status") == "request_tests":
        # ═══ SCENARIO B: Order Diagnostic Tests ═══
        response_data["reply"] = decision.get("reply_text", "I need some laboratory tests to confirm the diagnosis.")
        response_data["clinical_impression"] = decision.get("clinical_impression", "Under investigation")
        response_data["urgency"] = decision.get("urgency", "Routine")
        response_data["differential_diagnosis"] = decision.get("differential_diagnosis", [])
        
        # Format test requests
        raw_tests = decision.get("requested_tests", [])
        formatted_tests = []
        for test in raw_tests:
            if isinstance(test, dict):
                formatted_tests.append({
                    "name": test.get("name", "Unknown Test"),
                    "rationale": test.get("rationale", "")
                })
            else:
                formatted_tests.append({"name": str(test), "rationale": ""})
        
        response_data["requested_tests"] = formatted_tests
        memory.last_question = response_data["reply"]
        
        print(f"🔬 TESTS REQUESTED ({response_data['urgency']}):")
        for test in formatted_tests:
            print(f"   - {test['name']}: {test['rationale']}")
    
    elif decision.get("status") == "diagnosis_ready":
        # ═══ SCENARIO C: Diagnosis Confirmed ═══
        response_data["reply"] = "Diagnosis has been established based on clinical findings."
        response_data["diagnosis_data"] = decision
        
        # Extract primary diagnosis details
        if "primary_diagnosis" in decision:
            dx = decision["primary_diagnosis"]
            print(f"\n{'='*60}")
            print(f"✅ DIAGNOSIS: {dx.get('name_english', 'Unknown')}")
            print(f"   ICD-11: {dx.get('icd11_code', 'N/A')}")
            print(f"   Confidence: {dx.get('confidence', 0)*100:.1f}%")
            print(f"{'='*60}\n")
    
    else:
        # ═══ SCENARIO D: Error/Fallback ═══
        error_msg = decision.get('error', 'Unknown error in diagnostic system')
        response_data["reply"] = f"I apologize, there was a technical issue: {error_msg}"
        response_data["status"] = "error"
        print(f"❌ ERROR: {error_msg}")
    
    # ─────────────────────────────────────────────────────
    # 7. SAVE ASSISTANT RESPONSE TO HISTORY
    # ─────────────────────────────────────────────────────
    memory.history.append({"role": "assistant", "content": response_data["reply"]})
    
    print(f"🤖 RESPONSE: {response_data['reply'][:100]}...")
    
    return response_data

@app.post("/reset/{session_id}")
def reset_session(session_id: str):
    """Reset a patient session"""
    if session_id in SESSIONS:
        del SESSIONS[session_id]
        return {"status": "success", "message": "Session reset"}
    return {"status": "not_found", "message": "Session not found"}

@app.get("/session/{session_id}")
def get_session(session_id: str):
    """Retrieve session data for review"""
    if session_id not in SESSIONS:
        raise HTTPException(status_code=404, detail="Session not found")
    
    memory = SESSIONS[session_id]
    return {
        "session_id": session_id,
        "confirmed_symptoms": memory.confirmed,
        "negated_symptoms": memory.negated,
        "history": memory.history
    }