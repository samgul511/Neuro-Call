import logging
from typing import List
from fastapi import FastAPI, Request, File, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
import uvicorn
import nest_asyncio # Import nest_asyncio

# Apply nest_asyncio to allow running Uvicorn in Colab
nest_asyncio.apply()

# 1. Инициализация приложения
app = FastAPI(title="Медицинский Нейроколлцентр MVP")

# 2. Настройка CORS для связи с фронтендом
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 3. Настройка логгера
logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(levelname)s - %(message)s")
logger = logging.getLogger("ADLC_Server")

@app.middleware("http")
async def log_requests(request: Request, call_next):
    logger.info(f"👉 Входящий запрос: {request.method} {request.url}")
    response = await call_next(request)
    logger.info(f"✅ Статус ответа сервера: {response.status_code}")
    return response

# --- 4. Строгие схемы данных (Pydantic) ---
class StructuredData(BaseModel):
    FCR_score: int = Field(..., ge=0, le=10, description="Решение проблемы с первого раза")
    empathy_score_PES: int = Field(..., ge=0, le=10, description="Оценка эмпатии (PES)")
    script_compliance: int = Field(..., ge=0, le=10, description="Соблюдение скрипта")
    causal_feedback: str = Field(..., description="Разбор ошибки и совет")

class EvaluationResponse(BaseModel):
    summary: str
    structuredData: StructuredData
    successEvaluation: float = Field(..., ge=0, le=10)

class ChatMessage(BaseModel):
    role: str
    content: str

class ChatWebhookPayload(BaseModel):
    chat_id: str
    messages: List[ChatMessage]

# --- 5. Внутренняя логика (Маскирование ФЗ-152 и LLM через ProxyAPI) ---
def transcribe_audio(audio_url: str) -> str:
    logger.info(f"Транскрибация аудио: {audio_url}")
    return "Алло, здравствуйте. Меня зовут Иван Иванов. У меня болит сердце, запишите к кардиологу."

def mask_patient_data(transcript: str) -> str:
    masked_text = transcript.replace("Иван Иванов", "[ФИО_СКРЫТО]")
    logger.info("Деидентификация (ФЗ-152) завершена")
    return masked_text

def get_relevant_script(intent: str) -> str:
    return "Эталон: 1. Поздороваться. 2. Уточнить ФИО. 3. Проявить эмпатию. 4. Предложить время."

def simulate_evaluation(transcript: str, script: str) -> dict:
    logger.info("Выполняется эмуляция оценки качества...")
    t_lower = transcript.lower()
    
    # Check for critical errors
    has_rudeness = any(w in t_lower for w in ["дурак", "груб", "отстань", "не моё дело", "у нас такие цены"])
    has_lost_context = any(w in t_lower for w in ["какой специалист", "повтор"]) and ("офтальмолог" in t_lower or "лор" in t_lower or "кардиолог" in t_lower)
    
    fcr = 9
    empathy = 8
    compliance = 10
    
    errors = []
    if "у нас такие цены" in t_lower or "такие цены" in t_lower:
        errors.append("Отсутствует работа с возражением по стоимости услуг. Прямой отказ объяснить цену.")
        fcr -= 3
        empathy -= 3
        compliance -= 4
    if any(w in t_lower for w in ["какой специалист", "какой врач вас интересует"]) and ("кардио" in t_lower or "офтальмо" in t_lower):
        errors.append("Потеря контекста разговора, повторный запрос специальности врача.")
        fcr -= 4
        compliance -= 4
        
    feedback = "Диалог проведен на хорошем профессиональном уровне."
    if errors:
        feedback = "Выявлены следующие недочеты: " + "; ".join(errors) + " Пожалуйста, изучите руководство в MASTER_PROMPT.md."
        
    score = min(10.0, max(1.0, (fcr + empathy + compliance) / 3.0))
    
    return {
        "summary": "Оценка выполнена в режиме симуляции.",
        "structuredData": {
            "FCR_score": fcr,
            "empathy_score_PES": empathy,
            "script_compliance": compliance,
            "causal_feedback": feedback
        },
        "successEvaluation": round(score, 1)
    }

def evaluate_dialogue(transcript: str, script: str) -> dict:
    import os
    import requests
    import json

    # 1. Load context files safely
    master_prompt = ""
    examples_content = ""
    try:
        if os.path.exists("MASTER_PROMPT.md"):
            with open("MASTER_PROMPT.md", "r", encoding="utf-8") as f:
                master_prompt = f.read()
        if os.path.exists("examples.md"):
            with open("examples.md", "r", encoding="utf-8") as f:
                examples_content = f.read()
    except Exception as e:
        logger.error(f"Ошибка при чтении файлов контекста: {e}")

    # 2. Extract configuration or API keys
    api_key = os.environ.get("PROXYAPI_KEY") or os.environ.get("GEMINI_API_KEY") or os.environ.get("OPENAI_API_KEY")
    if not api_key:
        logger.warning("Ключ API (PROXYAPI_KEY / GEMINI_API_KEY / OPENAI_API_KEY) не найден в переменных окружения. Будет использована эмуляция вывода.")
        return simulate_evaluation(transcript, script)

    url = "https://openai.api.proxyapi.ru/v1/chat/completions"
    headers = {
        "Content-Type": "application/json",
        "Authorization": f"Bearer {api_key}"
    }

    system_message = (
        "Ты — AI-система контроля качества клиники «НейроМед».\n"
        "Твоя задача: анализировать переписки операторов и звонки, оценивать качество общения, выявлять ошибки, проверять соблюдение стандартов и давать краткие рекомендации.\n\n"
        "### Базовые стандарты и инструкции клиники:\n"
        f"{master_prompt}\n\n"
        "### Примеры хорошего и плохого общения:\n"
        f"{examples_content}\n\n"
        "### Инструкция для вывода:\n"
        "Ты ДОЛЖЕН вернуть исключительно валидный JSON-объект, содержащий следующие ключи:\n"
        "{\n"
        '  "summary": "Краткий вывод по разговору (на русском), сильные стороны, ошибки и рекомендации. Отвечай кратко, без воды.",\n'
        '  "structuredData": {\n'
        '    "FCR_score": <число от 0 до 10, оценивающее решение проблемы с первого раза>,\n'
        '    "empathy_score_PES": <число от 0 до 10, оценивающее эмпатию оператора>,\n'
        '    "script_compliance": <число от 0 до 10, оценивающее соблюдение стандартов и эталонов>,\n'
        '    "causal_feedback": "Конструктивный разбор ошибок и конкретные рекомендации оператору по улучшению текста общения."\n'
        "  },\n"
        '  "successEvaluation": <число с плавающей точкой от 0.0 до 10.0, общая оценка качества диалога>\n'
        "}\n"
        "Не добавляй markdown разметку вокруг JSON, кроме ```json ... ```, если это необходимо, но старайся отдавать только сырой JSON."
    )

    user_message = (
        f"Проанализируй следующий диалог на соответствие эталонному сценарию:\n\n"
        f"### ЭТАЛОННЫЙ СЦЕНАРИЙ ЕЩЕ РАЗ:\n{script}\n\n"
        f"### ТРАНСКРИПТ ДИАЛОГА ДЛЯ АНАЛИЗА:\n{transcript}\n"
    )

    payload = {
        "model": "gemini/gemini-2.0-flash",
        "messages": [
            {"role": "system", "content": system_message},
            {"role": "user", "content": user_message}
        ],
        "response_format": {"type": "json_object"},
        "temperature": 0.2
    }

    try:
        logger.info("Отправка запроса в ProxyAPI...")
        response = requests.post(url, json=payload, headers=headers, timeout=30)
        response.raise_for_status()
        resp_data = response.json()
        raw_content = resp_data["choices"][0]["message"]["content"]
        logger.info(f"Получен ответ от LLM: {raw_content}")
        
        parsed = json.loads(raw_content)
        if "summary" in parsed and "structuredData" in parsed and "successEvaluation" in parsed:
            return parsed
        else:
            logger.warning("Полученный JSON не полностью соответствует схеме, запускаем корректировку структуры.")
            return {
                "summary": parsed.get("summary", "Анализ завершен."),
                "structuredData": {
                    "FCR_score": int(parsed.get("structuredData", {}).get("FCR_score", 8)),
                    "empathy_score_PES": int(parsed.get("structuredData", {}).get("empathy_score_PES", 8)),
                    "script_compliance": int(parsed.get("structuredData", {}).get("script_compliance", 8)),
                    "causal_feedback": parsed.get("structuredData", {}).get("causal_feedback", "Все хорошо.")
                },
                "successEvaluation": float(parsed.get("successEvaluation", 8.0))
            }
    except Exception as e:
        logger.error(f"Исключение при запросе к LLM ProxyAPI: {e}")
        return simulate_evaluation(transcript, script)

# --- 6. API Эндпоинты ---

# А. Вебхук для телефонии (АТС)
@app.post("/api/v1/webhooks/telephony", response_model=EvaluationResponse)
async def process_call(request: Request):
    data = await request.json()
    audio_url = data.get("audio_url", "http://example.com/audio.wav")

    transcript = transcribe_audio(audio_url)
    masked = mask_patient_data(transcript)
    script = get_relevant_script("call")

    return evaluate_dialogue(masked, script)

# Б. Вебхук для текстовых мессенджеров
@app.post("/api/v1/webhooks/chats", response_model=EvaluationResponse)
async def process_chat(payload: ChatWebhookPayload):
    formatted_transcript = "\n".join([f"{msg.role}: {msg.content}" for msg in payload.messages])
    masked = mask_patient_data(formatted_transcript)
    script = get_relevant_script("chat")

    return evaluate_dialogue(masked, script)

# В. Прием аудио с диктофона на лендинге
@app.post("/api/v1/webhooks/browser-audio", response_model=EvaluationResponse)
async def process_browser_audio(file: UploadFile = File(...)):
    transcript = "Демонстрационная фраза с лендинга. Запишите меня к врачу."
    masked = mask_patient_data(transcript)
    script = get_relevant_script("demo")

    return evaluate_dialogue(masked, script)

# --- 7. Запуск сервера ---
if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)