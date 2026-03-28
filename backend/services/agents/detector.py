import json
import re
from services.ai_service import ask_ai

def detector_agent(answer):
    word_count = len(answer.split())
    sentence_count = len(re.findall(r'[.!?]+', answer)) or 1
    avg_sentence_len = word_count / sentence_count

    ai_phrases = [
        "i would like to", "i am passionate about", "leverage", "utilize",
        "furthermore", "in conclusion", "it is worth noting", "play a crucial role",
        "i am excited to", "as an ai", "i strive to", "in today's world",
        "innovative solutions", "fast-paced environment", "team player",
        "i am committed to", "delve into", "certainly", "absolutely",
        "of course", "i'd be happy to", "great question"
    ]
    lower_answer = answer.lower()
    phrase_hits = sum(1 for p in ai_phrases if p in lower_answer)

    personal_markers = ["i was", "i did", "my ", "we ", "our ", "i felt", "i learned", "i built", "i worked"]
    personal_hits = sum(1 for p in personal_markers if p in lower_answer)

    has_bullet_structure = answer.count('\n') > 2
    has_numbered_list = bool(re.search(r'\n\s*\d+[\.\)]\s', answer))
    too_long = word_count > 200
    too_perfect = avg_sentence_len > 25

    heuristic_score = 0
    heuristic_score += min(phrase_hits * 2, 4)
    heuristic_score += 2 if has_bullet_structure else 0
    heuristic_score += 1 if has_numbered_list else 0
    heuristic_score += 1 if too_long else 0
    heuristic_score += 1 if too_perfect else 0
    heuristic_score -= min(personal_hits, 3)
    heuristic_score = max(0, min(10, heuristic_score))

    prompt = f'''You are an expert at detecting AI-generated interview answers.

Analyze this answer carefully. Look for:
- Generic buzzword-heavy language with no specific personal experience
- Perfect structure with no personality or natural speech patterns
- Phrases like "leverage", "utilize", "furthermore", "in conclusion"
- Lack of specific details, names, projects, or mistakes
- Overly formal tone that no real person would use in conversation

Answer: {answer}

Be strict. If it reads like ChatGPT trying to sound human, mark it as AI.

Respond ONLY with valid JSON:
{{"is_ai": <true or false>, "confidence": <1-10>, "reason": "<one specific observation>"}}'''

    try:
        raw = ask_ai(prompt, system="You are an AI content detector.", max_tokens=300)
        raw = raw.strip().strip("```json").strip("```").strip()
        ai_result = json.loads(raw)
    except Exception as e:
        print(f"Detector agent error: {e}")
        ai_result = {"is_ai": False, "confidence": 5, "reason": "Could not analyze"}

    ai_confidence = ai_result.get("confidence", 5)
    ai_flagged = ai_result.get("is_ai", False)
    combined_confidence = round((heuristic_score + ai_confidence) / 2, 1)
    is_flagged = ai_flagged or heuristic_score >= 5

    return {
        "is_ai": is_flagged,
        "is_copied": False,
        "confidence": combined_confidence,
        "reason": ai_result.get("reason", "Heuristic pattern match"),
        "heuristic_score": heuristic_score,
        "phrase_hits": phrase_hits
    }