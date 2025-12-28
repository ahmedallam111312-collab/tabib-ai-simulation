export interface Message {
    role: 'user' | 'assistant';
    content: string;
}

export interface LabResult {
    name: string;      // e.g. "Troponin"
    value: string;     // e.g. "0.5"
    ref_range: string; // e.g. "< 0.04"
}

export interface Vitals {
    [key: string]: string; // e.g. { "bp": "120/80", "hr": "80" }
}

// ✅ NEW: Test request structure from backend
export interface TestRequest {
    name: string;         // e.g. "Troponin I"
    rationale?: string;   // e.g. "To check for heart muscle damage"
}

// ✅ NEW: Differential diagnosis item
export interface DifferentialDiagnosis {
    condition: string;    // e.g. "Acute Coronary Syndrome"
    likelihood: string;   // e.g. "High", "Moderate", "Low"
    reasoning: string;    // Clinical explanation
}

// ✅ NEW: Primary diagnosis structure
export interface PrimaryDiagnosis {
    name_english: string;
    icd11_code?: string;
    confidence: number;
    evidence?: string[];           // List of supporting clinical findings
    thought_process?: string;      // Detailed reasoning
}

// ✅ UPDATED: Management structure (now more detailed)
export interface ManagementPlan {
    immediate_english?: string;         // Legacy format
    immediate_user_lang?: string;       // Legacy format
    immediate_actions?: string[];       // New format: list of actions
    disposition?: string;               // e.g. "Transfer to CCU"
    follow_up?: string;                 // Follow-up plan
    patient_education?: string;         // Patient explanation
}

// ✅ UPDATED: Diagnosis data structure
export interface DiagnosisData {
    status: string;

    // Legacy format (for backward compatibility)
    name_english?: string;
    name_user_lang?: string;
    confidence?: number;
    thought_process?: string;
    labs?: string[];

    // New enhanced format
    primary_diagnosis?: PrimaryDiagnosis;
    differential_considered?: Array<{
        ruled_out: string;
        reason: string;
    }>;
    management?: ManagementPlan;
    red_flags_to_monitor?: string[];
}

// ✅ UPDATED: Chat response structure
export interface ChatResponse {
    session_id: string;
    reply: string;
    status: string;  // "ask_question" | "request_tests" | "diagnosis_ready" | "error"

    // Symptom tracking
    confirmed_symptoms: string[];
    negated_symptoms: string[];

    // When status = "request_tests"
    clinical_impression?: string;
    differential_diagnosis?: DifferentialDiagnosis[];
    urgency?: 'STAT' | 'Routine';
    requested_tests?: TestRequest[];  // ✅ Changed from string[] to TestRequest[]

    // When status = "diagnosis_ready"
    diagnosis_data?: DiagnosisData;
}