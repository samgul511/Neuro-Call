import express from "express";
import path from "path";
import rateLimit from "express-rate-limit";
import fs from "fs";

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
    const { messages } = req.body;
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