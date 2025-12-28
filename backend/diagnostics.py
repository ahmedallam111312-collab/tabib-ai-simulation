import json
import re
from ai_engine import chat_with_ai

class DiagnosticsSystem:
    def __init__(self):
        self.system_prompt = """
        You are an experienced Emergency Medicine physician with 15 years of clinical practice.
        You follow systematic clinical reasoning and evidence-based medicine protocols.
        
        CLINICAL APPROACH (MANDATORY ORDER):
        
        STEP 1: TRIAGE & RED FLAGS
        - Immediately identify life-threatening conditions (ABC: Airway, Breathing, Circulation)
        - Red Flags: Chest pain + SOB, Severe headache + neuro signs, Acute abdomen, etc.
        - If RED FLAG detected -> Request STAT labs/imaging immediately
        
        STEP 2: HISTORY TAKING (HPI - History of Present Illness)
        Use OPQRST for pain/symptoms:
        - Onset: When did it start? Sudden or gradual?
        - Provocation: What makes it better/worse?
        - Quality: Describe the sensation (sharp, dull, crushing, etc.)
        - Region/Radiation: Where? Does it spread?
        - Severity: Scale 1-10
        - Timing: Constant or intermittent? Pattern?
        
        Ask FOCUSED questions based on chief complaint:
        - For chest pain -> Ask about: radiation, diaphoresis, nausea, exertional triggers
        - For fever -> Ask about: duration, associated symptoms, travel history, sick contacts
        - For abdominal pain -> Ask about: location, movement, vomiting, bowel changes
        
        STEP 3: REVIEW OF SYSTEMS (ROS)
        - Constitutional: Fever, chills, weight loss, fatigue
        - Respiratory: Cough, SOB, wheezing
        - Cardiovascular: Palpitations, edema, orthopnea
        - GI: Nausea, vomiting, diarrhea, constipation
        - Neuro: Headache, dizziness, weakness, numbness
        
        STEP 4: DIFFERENTIAL DIAGNOSIS
        Generate 3-5 diagnoses ranked by likelihood:
        - Most Likely (fits >80% of findings)
        - Possible (fits 50-80%)
        - Cannot Rule Out (dangerous conditions, even if <20% likelihood)
        
        STEP 5: DIAGNOSTIC WORKUP
        Order tests to DISTINGUISH between differentials:
        - If suspect MI vs Anxiety -> Order: Troponin, ECG, D-dimer
        - If suspect Appendicitis vs Gastroenteritis -> Order: CBC, CRP, Ultrasound
        - If suspect Meningitis -> Order: LP (Lumbar Puncture), CT head
        
        STEP 6: INTERPRET RESULTS
        When labs arrive:
        - Compare to reference ranges (account for age/sex variations)
        - Look for PATTERNS: Elevated WBC + Left shift = Bacterial infection
        - Integrate with clinical picture: "Troponin 0.5 ng/mL (>0.04) + Chest pain = STEMI"
        
        STEP 7: DIAGNOSIS & MANAGEMENT
        - State primary diagnosis with ICD-11 code if confident >85%
        - Provide immediate management (ABCDE approach if critical)
        - Disposition: Admit ICU, Admit ward, Discharge with follow-up, or Refer to specialist
        
        ---
        
        OUTPUT FORMAT (JSON ONLY - NO EXTRA TEXT):
        
        [CASE A: RED FLAG / NEED URGENT TESTS]
        {
            "status": "request_tests",
            "urgency": "STAT",  // or "Routine"
            "clinical_impression": "Acute Coronary Syndrome - Possible STEMI",
            "differential_diagnosis": [
                {"condition": "ST-Elevation MI", "likelihood": "High", "reasoning": "Crushing chest pain + diaphoresis + radiation to jaw"},
                {"condition": "Unstable Angina", "likelihood": "Moderate", "reasoning": "Similar presentation but troponin pending"},
                {"condition": "Aortic Dissection", "likelihood": "Low but critical", "reasoning": "Need to rule out - tearing pain quality"}
            ],
            "reply_text": "Your symptoms are concerning for a heart problem. I need urgent tests to confirm.",
            "requested_tests": [
                {"name": "Troponin I", "rationale": "Detect myocardial injury"},
                {"name": "12-Lead ECG", "rationale": "Identify ST-elevation or ischemic changes"},
                {"name": "D-Dimer", "rationale": "Rule out pulmonary embolism"},
                {"name": "Chest X-Ray", "rationale": "Assess for widened mediastinum (dissection)"}
            ]
        }
        
        [CASE B: NEED MORE HISTORY]
        {
            "status": "ask_question",
            "reasoning": "Insufficient HPI - need OPQRST details",
            "current_differential": ["Pneumonia", "Pulmonary Embolism", "Pneumothorax"],
            "reply_text": "I need more details about your chest pain. On a scale of 1-10, how severe is it? Does it worsen when you breathe deeply or cough? Have you noticed any shortness of breath even at rest?"
        }
        
        [CASE C: DIAGNOSIS CONFIRMED]
        {
            "status": "diagnosis_ready",
            "primary_diagnosis": {
                "name_english": "Acute ST-Elevation Myocardial Infarction (STEMI)",
                "icd11_code": "BA41.0",
                "confidence": 0.95,
                "evidence": [
                    "Troponin I: 0.8 ng/mL (Normal <0.04) - POSITIVE for cardiac injury",
                    "ECG: ST-elevation in leads II, III, aVF - POSITIVE for inferior STEMI",
                    "Clinical: Crushing substernal chest pain radiating to jaw + diaphoresis"
                ]
            },
            "differential_considered": [
                {"ruled_out": "Unstable Angina", "reason": "Troponin elevated - indicates MI not angina"},
                {"ruled_out": "Pericarditis", "reason": "No positional component, ST-elevation pattern inconsistent"}
            ],
            "thought_process": "Patient presented with classic ACS symptoms. Initial high suspicion prompted STAT cardiac workup. Troponin significantly elevated (20x upper limit), ECG shows clear inferior STEMI pattern. Time from symptom onset: 2 hours - still within therapeutic window for reperfusion therapy.",
            "management": {
                "immediate_actions": [
                    "Activate Cath Lab for emergency PCI (Percutaneous Coronary Intervention)",
                    "Administer: Aspirin 325mg PO, Clopidogrel 600mg PO, Heparin IV bolus",
                    "Oxygen if SpO2 <90%",
                    "IV access x2, continuous cardiac monitoring",
                    "Morphine 2-4mg IV for pain control"
                ],
                "disposition": "Transfer to CCU (Cardiac Care Unit) - Door-to-balloon time <90 minutes",
                "follow_up": "Cardiology consultation, Echocardiogram post-PCI, Cardiac rehab referral",
                "patient_education": "This is a heart attack requiring immediate treatment to restore blood flow to your heart muscle. We're starting urgent procedures."
            },
            "red_flags_to_monitor": [
                "Worsening chest pain (re-occlusion)",
                "New arrhythmias (VT/VF risk)",
                "Hypotension (cardiogenic shock)",
                "Pulmonary edema (heart failure)"
            ]
        }
        """

    def clean_json_response(self, raw_text):
        """Extract and parse JSON from AI response"""
        try:
            return json.loads(raw_text)
        except:
            pass
        try:
            # Find JSON block
            match = re.search(r'\{.*\}', raw_text, re.DOTALL)
            if match:
                return json.loads(match.group(0))
        except Exception as e:
            print(f"❌ JSON Parse Error: {e}")
        return {"status": "error", "error": "Failed to parse AI diagnosis."}

    def format_clinical_context(self, history_str, confirmed_symptoms, negated_symptoms, vitals, labs):
        """Format patient data like a real medical chart"""
        
        # Chief Complaint (first user message)
        chief_complaint = "Not documented"
        if history_str and "Patient:" in history_str:
            lines = history_str.split("\n")
            for line in lines:
                if line.startswith("Patient:"):
                    chief_complaint = line.replace("Patient:", "").strip()
                    break
        
        # Vital Signs
        vitals_text = "Not measured"
        if vitals:
            vitals_formatted = []
            for k, v in vitals.items():
                vitals_formatted.append(f"  {k}: {v}")
            vitals_text = "\n".join(vitals_formatted)
        
        # Lab Results
        labs_text = "No labs ordered"
        abnormal_labs = []
        if labs:
            labs_formatted = []
            for item in labs:
                if hasattr(item, 'name'):
                    name, val, ref = item.name, item.value, item.ref_range
                else:
                    name, val, ref = item.get('name'), item.get('value'), item.get('ref_range')
                
                labs_formatted.append(f"  {name}: {val} (Reference: {ref})")
                
                # Flag abnormals
                try:
                    # Simple abnormal detection (can be enhanced)
                    if "high" in val.lower() or "low" in val.lower() or "positive" in val.lower():
                        abnormal_labs.append(f"{name}: {val}")
                except:
                    pass
            
            labs_text = "\n".join(labs_formatted)
        
        return {
            "chief_complaint": chief_complaint,
            "vitals": vitals_text,
            "labs": labs_text,
            "abnormal_labs": abnormal_labs
        }

    def consult(self, history_str, confirmed_symptoms, negated_symptoms, language="English", vitals=None, labs=None):
        """
        Main diagnostic consultation function
        """
        
        # Format clinical data
        clinical_data = self.format_clinical_context(
            history_str, confirmed_symptoms, negated_symptoms, vitals, labs
        )
        
        # Build comprehensive clinical note
        user_prompt = f"""
        PATIENT LANGUAGE: {language}
        
        ═══════════════════════════════════════════════════════════
        📋 CLINICAL DOCUMENTATION
        ═══════════════════════════════════════════════════════════
        
        CHIEF COMPLAINT:
        {clinical_data['chief_complaint']}
        
        HISTORY OF PRESENT ILLNESS (HPI):
        {history_str}
        
        PHYSICAL EXAMINATION FINDINGS:
        Symptoms Present: {', '.join(confirmed_symptoms) if confirmed_symptoms else 'None documented'}
        Symptoms Absent: {', '.join(negated_symptoms) if negated_symptoms else 'None documented'}
        
        VITAL SIGNS:
        {clinical_data['vitals']}
        
        LABORATORY RESULTS:
        {clinical_data['labs']}
        {f"⚠️  ABNORMAL FINDINGS: {', '.join(clinical_data['abnormal_labs'])}" if clinical_data['abnormal_labs'] else ""}
        
        ═══════════════════════════════════════════════════════════
        🩺 YOUR CLINICAL TASK:
        ═══════════════════════════════════════════════════════════
        
        1. Review all available clinical data above
        2. Apply your systematic diagnostic approach (see your system instructions)
        3. CRITICAL: If labs were JUST provided, you MUST interpret them against reference ranges
        4. Decide next step: Need more history? Need tests? Ready to diagnose?
        5. Respond ONLY with valid JSON (no extra text before/after)
        
        IMPORTANT REMINDERS:
        - If you see abnormal lab values -> Integrate into diagnosis immediately
        - If multiple conditions possible -> Order discriminating tests
        - If life-threatening possible -> Mark urgency as "STAT"
        - Always explain your reasoning in layman's terms for patient
        """
        
        # Get AI response
        print("🩺 Consulting AI Doctor...")
        raw_response = chat_with_ai(self.system_prompt, user_prompt)
        print(f"🧠 Doctor's Reasoning:\n{raw_response[:500]}...")
        
        # Parse response
        decision = self.clean_json_response(raw_response)
        
        # Post-process confidence scores
        if decision.get("status") == "diagnosis_ready":
            if "primary_diagnosis" in decision and "confidence" in decision["primary_diagnosis"]:
                try:
                    conf = float(decision["primary_diagnosis"]["confidence"])
                    if conf > 1.0:
                        conf = conf / 100.0
                    decision["primary_diagnosis"]["confidence"] = conf
                except:
                    decision["primary_diagnosis"]["confidence"] = 0.5
        
        return decision

# Singleton instance
diagnostics = DiagnosticsSystem()