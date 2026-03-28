import os
from openai import OpenAI

API_KEY = "rc_809c2652b0a9fb75080e091278514a7567042f544e07317c87152f9d5599862d"

def get_client():
    return OpenAI(
        api_key=API_KEY,
        base_url="https://api.featherless.ai/v1",
    )

def ask_ai(prompt, system="You are an expert hiring assistant.", max_tokens=100):
    try:
        client = get_client()
        response = client.chat.completions.create(
            model="deepseek-ai/DeepSeek-V3-0324",
            messages=[
                {"role": "system", "content": system},
                {"role": "user", "content": prompt},
            ],
            temperature=0.7,
            max_tokens=max_tokens,
        )
        return response.choices[0].message.content.strip()
    except Exception as e:
        print(f"AI error: {e}")
        return '{"score":5,"remark":"fallback"}'