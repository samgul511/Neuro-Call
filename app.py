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

# --- 5. Внутренняя логика (Маскирование ФЗ-152 и LLM) ---
def transcribe_audio(audio_url: str) -> str:
    logger.info(f"Транскрибация аудио: {audio_url}")
    return "Алло, здравствуйте. Меня зовут Иван Иванов. У меня болит сердце, запишите к кардиологу."

def mask_patient_data(transcript: str) -> str:
    masked_text = transcript.replace("Иван Иванов", "[ФИО_СКРЫТО]")
    logger.info("Деидентификация (ФЗ-152) завершена")
    return masked_text

def get_relevant_script(intent: str) -> str:
    return "Эталон: 1. Поздороваться. 2. Уточнить ФИО. 3. Проявить эмпатию. 4. Предложить время."

def evaluate_dialogue(transcript: str, script: str) -> dict:
    # Здесь в будущем будет реальный вызов LLM (с учетом проксирования, если это Gemini)
    logger.info("Генерация оценок через LLM...")
    return {
        "summary": "Демонстрационный диалог обработан успешно.",
        "structuredData": {
            "FCR_score": 9,
            "empathy_score_PES": 8,
            "script_compliance": 10,
            "causal_feedback": f"Система проанализировала текст: '{transcript}'. Выявлено хорошее соблюдение скрипта."
        },
        "successEvaluation": 9.0
    }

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