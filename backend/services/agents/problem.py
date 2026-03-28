import json
from services.ai_service import ask_ai

def problem_agent(answer):
    prompt = f'''You are a problem-solving evaluator.
Evaluate this interview answer for analytical thinking, creativity, and structured reasoning:

Answer: {answer}

Respond ONLY with valid JSON, no extra text:
{{"score": <number 1-10>, "remark": "<one sentence feedback>"}}'''
    try:
        raw = ask_ai(prompt, system="You are a problem-solving evaluator.", max_tokens=300)
        raw = raw.strip().strip("```json").strip("```").strip()
        return json.loads(raw)
    except Exception as e:
        print(f"Problem agent error: {e}")
        return {"score": 5, "remark": "Could not evaluate"}