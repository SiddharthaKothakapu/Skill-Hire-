import json
from services.ai_service import ask_ai

def final_agent(answers):
    formatted = "\n".join([f"Q{i+1}: {a}" for i, a in enumerate(answers)])
    prompt = f'''You are a hiring manager making a final decision.
Review these interview answers:

{formatted}

Based on overall quality, decide if the candidate should be selected.

Respond ONLY with valid JSON, no extra text:
{{"final_score": <number 1-10>, "decision": "<selected or rejected>", "summary": "<2-3 sentence overall assessment>"}}'''
    try:
        raw = ask_ai(prompt, system="You are a hiring manager.", max_tokens=500)
        raw = raw.strip().strip("```json").strip("```").strip()
        return json.loads(raw)
    except Exception as e:
        print(f"Final agent error: {e}")
        return {"final_score": 5, "decision": "rejected", "summary": "Could not generate final evaluation."}