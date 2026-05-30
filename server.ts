import express from "express";
import path from "path";
import rateLimit from "express-rate-limit";
import fs from "fs";
import dotenv from "dotenv";

dotenv.config();

async function startServer() {
  console.log("Starting server initialization...");
  const app = express();
  
  process.on("uncaughtException", (err) => {
    console.error("Uncaught Exception:", err);
  });

  process.on("unhandledRejection", (reason, promise) => {
    console.error("Unhandled Rejection at:", promise, "reason:", reason);
  });

  // Доверяем прокси
  app.set("trust proxy", 1);
  
  const PORT = 3000;

  app.use(express.json());

  // Логирование всех входящих запросов
  app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
    next();
  });

  const DATA_DIR = path.join(process.cwd(), "data");
  const HISTORY_FILE = path.join(DATA_DIR, "history.json");

  // Ensure data directory exists
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  let analysisHistory: any[] = [];
 const conversations = new Map();

function getDefaultState() {
return {
stage: "specialist_selection",
specialist: null,
selectedTime: null,
patientName: null
};
}

  if (fs.existsSync(HISTORY_FILE)) {
    try {
      analysisHistory = JSON.parse(fs.readFileSync(HISTORY_FILE, "utf-8"));
      console.log(`Loaded ${analysisHistory.length} items from persistent history:`, HISTORY_FILE);
    } catch (err) {
      console.error("Error loading persistent history file, starting empty:", err);
    }
  } else {
    console.log("No persistent history file found, initializing empty.");
  }

  const saveHistory = () => {
    try {
      fs.writeFileSync(HISTORY_FILE, JSON.stringify(analysisHistory, null, 2), "utf-8");
      console.log(`Successfully saved ${analysisHistory.length} items to persistent history.`);
    } catch (err) {
      console.error("Error saving persistent history:", err);
    }
  };

  const getRuDateTime = () => {
    const now = new Date();
    return {
      date: now.toLocaleDateString("ru-RU"),
      time: now.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" }),
      iso: now.toISOString()
    };
  };

  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
  });

  // Новый NLU эндпоинт через ProxyAPI (OpenAI-совместимый)
  app.post("/api/v1/nlu/parse", async (req, res) => {
    try {
      const { text, stage } = req.body;
      if (!text) {
        return res.status(400).json({ error: "Missing required parameter 'text'" });
      }

      // Использование PROXYAPI_KEY или PROXY_API_KEY
      const proxyApiKey = process.env.PROXYAPI_KEY || process.env.PROXY_API_KEY;
      if (!proxyApiKey) {
        console.warn("[NLU API] PROXYAPI_KEY is not defined. Falling back to offline logic.");
        return res.json({
          intent: "",
          specialist: null,
          complaints: null,
          agreed_to_booking: false,
          selected_time: null,
          patient_name: null,
          confidence: 0.0
        });
      }

      const prompt = `Анализируй фразу пациента в контексте этапа диалога "${stage || "unknown"}" для клиники "НейроМед".
Фраза пациента: "${text}"

Правила извлечения:
1. Слоты:
   - specialist: врач, к которому хочет пациент (лор, невролог, косметолог, гинеколог, уролог, кардиолог, гастроэнтеролог). Если не указан и нет жалоб, указывающих на него, верни пустую строку.
   - complaints: краткое описание жалоб или причин обращения на русском (например: "боль в горле", "удаление родинки", "боли в спине"). Если нет, верни пустую строку.
   - selected_time: выбранное время, например "10:00" или "14:30". Если нет, верни пустую строку.
   - patient_name: имя пациента, если он представился. Если нет, верни пустую строку.
2. Интенты:
   - "greeting" - приветствие
   - "book_appointment" - намерение записаться
   - "complain_symptoms" - описание симптомов/жалоб
   - "select_time" - выбор времени приема
   - "provide_name" - предоставление имени
   - "objection_think" - возражение "я подумаю/посоветуюсь"
   - "price_complaint" - возражение насчет цены ("дорого", "скидка")
   - "alternative_booking" - просьба дать другой вариант ("другой вариант", "другой врач")
   - "emergency" - экстренные симптомы (сильная боль, удушье, потеря сознания, инсульт, инфаркт)
   - "other" - прочее
3. confidence: твоя уверенность в извлечении от 0.0 до 1.0. Если фраза неоднозначная, занизь confidence.

Ты ДОЛЖЕН вернуть исключительно валидный JSON-объект следующего формата:
{
  "intent": "строка",
  "specialist": "строка",
  "complaints": "строка",
  "agreed_to_booking": булевое,
  "selected_time": "строка",
  "patient_name": "строка",
  "confidence": число
}`;

      const response = await fetch("https://openai.api.proxyapi.ru/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${proxyApiKey}`
        },
        body: JSON.stringify({
          model: "gemini/gemini-2.0-flash",
          messages: [
            { role: "system", content: "Ты — высокоточный NLU-модуль для клиники 'НейроМед'. Твоя цель — классифицировать изречение пациента и извлечь сущности." },
            { role: "user", content: prompt }
          ],
          response_format: { type: "json_object" },
          temperature: 0.1
        })
      });

      if (!response.ok) {
        throw new Error(`ProxyAPI returned HTTP status ${response.status}`);
      }

      const raw = await response.json();
      const content = raw.choices?.[0]?.message?.content;
      if (!content) {
        throw new Error("No content received from ProxyAPI endpoint.");
      }

      const parsed = JSON.parse(content.trim());

      const result = {
        intent: parsed.intent || "",
        specialist: parsed.specialist && parsed.specialist !== "" ? parsed.specialist.toLowerCase().trim() : null,
        complaints: parsed.complaints && parsed.complaints !== "" ? parsed.complaints.trim() : null,
        agreed_to_booking: !!parsed.agreed_to_booking,
        selected_time: parsed.selected_time && parsed.selected_time !== "" ? parsed.selected_time.trim() : null,
        patient_name: parsed.patient_name && parsed.patient_name !== "" ? parsed.patient_name.trim() : null,
        confidence: typeof parsed.confidence === "number" ? parsed.confidence : 0.0
      };

      res.json(result);
    } catch (error: any) {
      console.error("[NLU API ERROR] Fail via ProxyAPI:", error);
      res.json({
        intent: "",
        specialist: null,
        complaints: null,
        agreed_to_booking: false,
        selected_time: null,
        patient_name: null,
        confidence: 0.0,
        error: error.message || String(error)
      });
    }
  });

  app.get("/api/v1/history", (req, res) => {
    console.log(`[API] Serving history: ${analysisHistory.length} items`);
    res.json(analysisHistory);
  });

  const apiLimiter = rateLimit({
    windowMs: 1 * 60 * 1000,
    max: 100, // Увеличим лимит, так как несколько компонентов запрашивают историю
    message: { error: "Специальная защита: Слишком много запросов. Попробуйте позже." },
    standardHeaders: true,
    legacyHeaders: false,
    validate: { trustProxy: false }, // Отключаем проверку, так как мы уже настроили trust proxy
  });

  const validateApiKey = (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const apiKey = req.headers["x-api-key"];
    const serverSecret = process.env.VITE_API_SECRET || "default_development_key";

    if (!apiKey || apiKey !== serverSecret) {
      return res.status(403).json({ error: "Доступ заблокирован: Неверный API ключ." });
    }
    next();
  };

  app.post("/api/v1/webhooks/telephony", apiLimiter, validateApiKey, (req, res) => {
    const { callId, source, transcript } = req.body;
    const { date, time, iso } = getRuDateTime();

    setTimeout(() => {
      const isReal = source?.includes("Real Mic");
      const result = {
        id: callId || `C-${Math.random().toString(36).substr(2, 5).toUpperCase()}`,
        type: "call",
        operator: "Мария Garcia",
        patient: isReal ? "Вы (Тест-режим)" : "FZ-152",
        duration: isReal ? "Разговор окончен" : "3:45",
        timestamp: iso,
        date,
        time,
        kpis: { fcr: isReal ? 95 : 88, empathy: isReal ? 9.5 : 9.3, compliance: 100 },
        score: isReal ? 9.2 : 8.8,
        sentiment: "positive",
        causal_feedback: isReal 
          ? `AI Инсайт: (Ваша речь) Голос распознан успешно через Browser STT. Тональность позитивная. Соблюдение скрипта: 100%.`
          : "AI Инсайт: (Звонок) Пациент был встревожен, но оператор быстро успокоил его."
      };
      
      analysisHistory.push(result);
      saveHistory();
      res.json({ status: "success", ...result });
    }, 2000);
  });

  app.post("/api/v1/webhooks/chats", apiLimiter, validateApiKey, (req, res) => {
    const { messages, chat_id } = req.body;

const chatId = chat_id;

if (!conversations.has(chatId)) {
conversations.set(chatId, getDefaultState());
}

const state = conversations.get(chatId);

const lastMessage =
messages[messages.length - 1]?.content?.toLowerCase() || "";
if (lastMessage.includes("кардиолог")) {
state.specialist = "кардиолог";
state.stage = "complaints";
}

if (lastMessage.includes("14:30")) {
state.selectedTime = "14:30";
state.stage = "collect_name";
}

if (lastMessage.includes("10:00")) {
state.selectedTime = "10:00";
state.stage = "collect_name";
}

    const { date, time, iso } = getRuDateTime();
    
    console.log("Analyzing chat messages:", messages);

    setTimeout(() => {
      const result = {
        id: `M-${Math.random().toString(36).substr(2, 6).toUpperCase()}`,
        type: "chat",
        channel: "Web Chat",
        operator: "Алексей Смирнов",
        timestamp: iso,
        date,
        time,
        patient: "Web-User",
        kpis: { fcr: 94.5, empathy: 9.1, compliance: 98.2, car: 2.8 },
        score: 8.9,
        sentiment: "positive",
        status: "replied",
        causal_feedback: "AI Инсайт: Оператор отлично справился с возражениями пациента."
      };

      analysisHistory.push(result);
      saveHistory();
      
      res.json({
        status: "success",
        ...result
      });
    }, 1500);
  });

  const distPath = path.join(process.cwd(), "dist");
  const isProd = process.env.NODE_ENV === "production" && fs.existsSync(path.join(distPath, "index.html"));

  if (!isProd) {
    console.log("Serving in development mode using Vite middleware...");
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    console.log("Serving in production mode...");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  // Настройка прослушивания правильного порта
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Сервер контроля качества запущен на порту ${PORT}`);
  });
}

startServer();