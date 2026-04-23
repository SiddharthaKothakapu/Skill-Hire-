import requests
import os

API_KEY = os.environ.get("FEATHERLESS_API_KEY", "your_key_here")
URL = "https://api.featherless.ai/v1/chat/completions"

def ask_ai(prompt):
    try:
        res = requests.post(URL, headers={
            "Authorization": f"Bearer {API_KEY}",
            "Content-Type": "application/json"
        }, json={
            "model": "deepseek-ai/DeepSeek-V3-0324",
            "messages": [{"role": "user", "content": prompt}],
            "temperature": 0.3,
            "max_tokens": 300
        })
        return res.json()["choices"][0]["message"]["content"]
    except Exception as e:
        print(f"AI error: {e}")
        return '{"score":5,"remark":"fallback"}'