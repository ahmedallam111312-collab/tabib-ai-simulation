import os
from dotenv import load_dotenv

# Load environment variables from .env file
load_dotenv()

# ═════════════════════════════════════════════════════════════
# API CREDENTIALS (SECURE)
# ═════════════════════════════════════════════════════════════

# WHO ICD-11 API
WHO_CLIENT_ID = os.getenv("WHO_CLIENT_ID")
WHO_CLIENT_SECRET = os.getenv("WHO_CLIENT_SECRET")

# OpenRouter API Key
OPENROUTER_API_KEY = os.getenv("OPENROUTER_API_KEY")

# Groq API Key
GROQ_API_KEY = os.getenv("GROQ_API_KEY")

if not OPENROUTER_API_KEY:
    print("⚠️ WARNING: OPENROUTER_API_KEY is missing in .env file")

# ═════════════════════════════════════════════════════════════
# AI MODEL CONFIGURATION
# ═════════════════════════════════════════════════════════════

API_BASE_URL = "https://openrouter.ai/api/v1"

# 🩺 MEDICAL DIAGNOSIS MODEL SELECTION
# Option: Llama 3.3 70B (Best FREE option for medical tasks)
MODEL_NAME = "meta-llama/llama-3.3-70b-instruct:free"

# Temperature Settings
TEMPERATURE_DIAGNOSIS = 0.1   # Very low - we want consistent medical reasoning
TEMPERATURE_EXTRACTION = 0.0  # Zero - symptom extraction should be deterministic
TEMPERATURE_CHAT = 0.3        # Slightly higher for natural conversation

# Token Limits
MAX_TOKENS_DIAGNOSIS = 2000   # Allow detailed diagnostic reasoning
MAX_TOKENS_EXTRACTION = 500   # Symptom extraction is concise
MAX_TOKENS_CHAT = 1000        # Normal conversation

# Retry Configuration
MAX_RETRIES = 3
RETRY_DELAY = 2  # seconds

# ═════════════════════════════════════════════════════════════
# LEGACY APP CONFIGURATION
# ═════════════════════════════════════════════════════════════

APP_MODEL_NAME = "llama-3.3-70b-versatile" 
MAX_HISTORY_CONTEXT = 10

# ═════════════════════════════════════════════════════════════
# DATABASE CONFIGURATION
# ═════════════════════════════════════════════════════════════

DB_NAME = "icd11_data.db"

# ═════════════════════════════════════════════════════════════
# CLINICAL SETTINGS
# ═════════════════════════════════════════════════════════════

# Symptom Extraction
MAX_SYMPTOMS_PER_MESSAGE = 10 
DEDUPLICATE_SYMPTOMS = True    

# Diagnostic Confidence Thresholds
CONFIDENCE_THRESHOLD_DIAGNOSIS = 0.85 
CONFIDENCE_THRESHOLD_WARNING = 0.60    

# Test Ordering
MAX_TESTS_PER_REQUEST = 8      
PRIORITIZE_STAT_TESTS = True   

# Safety Limits
MAX_SESSION_DURATION_HOURS = 24 
MAX_MESSAGES_PER_SESSION = 50   

# ═════════════════════════════════════════════════════════════
# FEATURE FLAGS
# ═════════════════════════════════════════════════════════════

ENABLE_ICD11_LOOKUP = True      
ENABLE_DIFFERENTIAL_DIAGNOSIS = True
ENABLE_LAB_INTERPRETATION = True
ENABLE_RED_FLAG_DETECTION = True
ENABLE_CLINICAL_REASONING_LOG = True 

# Debugging
DEBUG_MODE = True  
LOG_AI_RESPONSES = True  

# ═════════════════════════════════════════════════════════════
# PROMPT ENGINEERING CONSTANTS
# ═════════════════════════════════════════════════════════════

ROLE_SYMPTOM_EXTRACTOR = "Medical NLP Specialist"
ROLE_DIAGNOSTICIAN = "Emergency Medicine Physician with 15 years experience"
ROLE_TRANSLATOR = "Medical Interpreter"

CLINICAL_FRAMEWORKS = {
    "pain_assessment": "OPQRST",
    "history_taking": "HPI + ROS + PMH",
    "triage": "ABCDE approach",
    "differential": "VINDICATE mnemonic"
}

MEDICAL_ABBREVIATIONS = {
    "SOB": "Shortness of Breath",
    "CP": "Chest Pain",
    "N/V": "Nausea/Vomiting",
    "LOC": "Loss of Consciousness",
    "MI": "Myocardial Infarction",
    "ACS": "Acute Coronary Syndrome",
    "PE": "Pulmonary Embolism",
    "CVA": "Cerebrovascular Accident (Stroke)"
}