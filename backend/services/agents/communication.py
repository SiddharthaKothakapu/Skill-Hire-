import json
from services.ai_service import ask_ai

def communication_agent(answer):
    prompt = f'''You are a communication skills evaluator.
Evaluate this interview answer for clarity, structure, and articulation:

Answer: {answer}

Respond ONLY with valid JSON, no extra text:
{{"score": <number 1-10>, "remark": "<one sentence feedback>"}}'''
    try:
        raw = ask_ai(prompt, system="You are a communication skills evaluator.", max_tokens=300)
        raw = raw.strip().strip("```json").strip("```").strip()
        return json.loads(raw)
    except Exception as e:
        print(f"Communication agent error: {e}")
        return {"score": 5, "remark": "Could not evaluate"}