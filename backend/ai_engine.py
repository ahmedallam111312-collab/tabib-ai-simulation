import json
import re
import time
from openai import OpenAI
from config import (
    OPENROUTER_API_KEY, 
    MODEL_NAME, 
    API_BASE_URL,
    MAX_RETRIES, 
    RETRY_DELAY,
    TEMPERATURE_DIAGNOSIS,
    TEMPERATURE_EXTRACTION,
    MAX_TOKENS_DIAGNOSIS,
    MAX_TOKENS_EXTRACTION,
    LOG_AI_RESPONSES
)

# ═════════════════════════════════════════════════════════════
# CLIENT SETUP
# ═════════════════════════════════════════════════════════════

client = OpenAI(
    base_url=API_BASE_URL,
    api_key=OPENROUTER_API_KEY,
)

# Fallback models if primary fails
FALLBACK_MODELS = [
    MODEL_NAME,  # Primary
    "meta-llama/llama-3.3-70b-instruct:free",  # Fallback 1
    "google/gemini-2.0-flash-exp:free",        # Fallback 2
    "meta-llama/llama-3.2-3b-instruct:free",   # Fallback 3 (smaller but fast)
]

# ═════════════════════════════════════════════════════════════
# CORE FUNCTION: Chat with AI (with retries and fallbacks)
# ═════════════════════════════════════════════════════════════

def chat_with_ai(
    system_prompt: str, 
    user_prompt: str, 
    temperature: float = TEMPERATURE_DIAGNOSIS,
    max_tokens: int = MAX_TOKENS_DIAGNOSIS,
    use_fallback: bool = True
) -> str:
    """
    Communicates with AI model with automatic retry and fallback logic.
    
    Args:
        system_prompt: Instructions for the AI
        user_prompt: User's question/input
        temperature: Randomness (0.0-1.0)
        max_tokens: Maximum response length
        use_fallback: Try alternative models if primary fails
    
    Returns:
        AI response as string, or error JSON
    """
    
    models_to_try = FALLBACK_MODELS if use_fallback else [MODEL_NAME]
    last_error = None
    
    for model_index, model in enumerate(models_to_try):
        for attempt in range(MAX_RETRIES):
            try:
                print(f"🤖 Calling AI: {model} (Attempt {attempt+1}/{MAX_RETRIES})")
                
                response = client.chat.completions.create(
                    model=model,
                    messages=[
                        {"role": "system", "content": system_prompt},
                        {"role": "user", "content": user_prompt}
                    ],
                    temperature=temperature,
                    max_tokens=max_tokens,
                )
                
                result = response.choices[0].message.content.strip()
                
                # Log if enabled
                if LOG_AI_RESPONSES:
                    print(f"✅ AI Response ({len(result)} chars): {result[:100]}...")
                
                return result
                
            except Exception as e:
                last_error = str(e)
                error_msg = str(e).lower()
                
                # Detect rate limiting
                if "rate limit" in error_msg or "429" in error_msg:
                    wait_time = RETRY_DELAY * (attempt + 1)
                    print(f"⚠️  Rate limited. Waiting {wait_time}s...")
                    time.sleep(wait_time)
                    continue
                
                # Detect timeout
                if "timeout" in error_msg:
                    print(f"⚠️  Request timeout. Retrying...")
                    time.sleep(RETRY_DELAY)
                    continue
                
                # Detect model overload
                if "overloaded" in error_msg or "unavailable" in error_msg:
                    print(f"⚠️  Model overloaded. Retrying...")
                    time.sleep(RETRY_DELAY * 2)
                    continue
                
                # Unknown error
                print(f"❌ Error with {model}: {e}")
                time.sleep(RETRY_DELAY)
        
        # If all retries failed for this model, try next fallback
        if model_index < len(models_to_try) - 1:
            print(f"⚠️  {model} failed. Trying fallback model...")
    
    # All models and retries exhausted
    error_response = {
        "status": "error",
        "error": f"All AI models failed. Last error: {last_error}"
    }
    return json.dumps(error_response)

# ═════════════════════════════════════════════════════════════
# AI ENGINE CLASS (For structured JSON responses)
# ═════════════════════════════════════════════════════════════

class AIEngine:
    """
    Wrapper for AI calls that expect structured JSON responses.
    Used by Extractor and Diagnostics systems.
    """
    # ... inside the AIEngine class ...

    def analyze_image(self, image_base64: str) -> dict:
        """
        Sends a lab report image to a Vision AI to extract data.
        """
        system_prompt = """
        You are a medical OCR assistant. 
        Extract lab results from this image into this JSON format:
        [
            {"name": "Test Name", "value": "Result Value", "ref_range": "Reference Range"}
        ]
        Return ONLY JSON. If you can't read it, return [].
        """
        
        try:
            # We use Gemini Flash because it supports images and is free/fast
            response = self.client.chat.completions.create(
                model="google/gemini-2.0-flash-exp:free",
                messages=[
                    {
                        "role": "user",
                        "content": [
                            {"type": "text", "text": system_prompt},
                            {
                                "type": "image_url",
                                "image_url": {
                                    "url": f"data:image/jpeg;base64,{image_base64}"
                                }
                            }
                        ]
                    }
                ]
            )
            return self._parse_json_safe(response.choices[0].message.content)
        except Exception as e:
            print(f"❌ Vision Error: {e}")
            return []

    def generate_json(
        self, 
        system_prompt: str, 
        user_prompt: str, 
        temperature: float = TEMPERATURE_EXTRACTION,
        max_tokens: int = MAX_TOKENS_EXTRACTION
    ) -> dict:
        """
        Calls AI and ensures response is valid JSON.
        
        Returns:
            Parsed JSON dict, or error dict if parsing fails
        """
        
        # Get raw response
        raw_text = chat_with_ai(
            system_prompt, 
            user_prompt, 
            temperature=temperature,
            max_tokens=max_tokens
        )
        
        # Try to parse JSON
        return self._parse_json_safe(raw_text)
    
    def _parse_json_safe(self, raw_text: str) -> dict:
        """
        Aggressively tries to extract valid JSON from AI response.
        """
        
        # Attempt 1: Direct parse (ideal case)
        try:
            return json.loads(raw_text)
        except:
            pass
        
        # Attempt 2: Remove markdown code fences
        try:
            cleaned = re.sub(r'```json\s*|\s*```', '', raw_text)
            return json.loads(cleaned)
        except:
            pass
        
        # Attempt 3: Find first JSON object in text
        try:
            match = re.search(r'\{.*\}', raw_text, re.DOTALL)
            if match:
                return json.loads(match.group(0))
        except:
            pass
        
        # Attempt 4: Find JSON array
        try:
            match = re.search(r'\[.*\]', raw_text, re.DOTALL)
            if match:
                return {"data": json.loads(match.group(0))}
        except:
            pass
        
        # Attempt 5: Try fixing common JSON errors
        try:
            # Fix trailing commas
            fixed = re.sub(r',\s*}', '}', raw_text)
            fixed = re.sub(r',\s*]', ']', fixed)
            return json.loads(fixed)
        except:
            pass
        
        # All parsing attempts failed
        print(f"❌ JSON Parse Failure. Raw response:\n{raw_text[:200]}...")
        return {
            "status": "error",
            "error": "Failed to parse JSON from AI response",
            "raw_response": raw_text[:500]  # Include snippet for debugging
        }
    
    def chat(
        self, 
        system_prompt: str, 
        user_prompt: str, 
        temperature: float = 0.3
    ) -> str:
        """
        Simple text-based chat (no JSON parsing).
        """
        return chat_with_ai(system_prompt, user_prompt, temperature=temperature)

# ═════════════════════════════════════════════════════════════
# SINGLETON INSTANCE
# ═════════════════════════════════════════════════════════════

ai_engine = AIEngine()

# ═════════════════════════════════════════════════════════════
# UTILITY FUNCTIONS
# ═════════════════════════════════════════════════════════════

def test_ai_connection() -> bool:
    """
    Quick health check to verify AI API is working.
    Returns True if successful, False otherwise.
    """
    try:
        response = chat_with_ai(
            system_prompt="You are a helpful assistant.",
            user_prompt="Reply with just: OK",
            temperature=0.0,
            max_tokens=10
        )
        return "ok" in response.lower()
    except:
        return False

def get_model_info() -> dict:
    """
    Returns information about current AI configuration.
    """
    return {
        "primary_model": MODEL_NAME,
        "fallback_models": FALLBACK_MODELS[1:],
        "api_base": API_BASE_URL,
        "max_retries": MAX_RETRIES,
        "retry_delay": RETRY_DELAY,
        "temperature_diagnosis": TEMPERATURE_DIAGNOSIS,
        "temperature_extraction": TEMPERATURE_EXTRACTION
    }

# ═════════════════════════════════════════════════════════════
# STARTUP CHECK
# ═════════════════════════════════════════════════════════════

if __name__ == "__main__":
    print("Testing AI Engine Connection...")
    print(f"Configuration: {get_model_info()}")
    
    if test_ai_connection():
        print("✅ AI Engine is operational!")
    else:
        print("❌ AI Engine connection failed. Check your API key and network.")