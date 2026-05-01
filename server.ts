import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import rateLimit from "express-rate-limit";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // 🛡️ ЗАЩИТА ОТ БОТОВ: 1. Ограничение частоты запросов
  const apiLimiter = rateLimit({
    windowMs: 1 * 60 * 1000, // 1 минута
    max: 10, // Лимит: 10 запросов в минуту с одного IP
    message: { error: "Специальная защита: Слишком много запросов. Попробуйте позже." },
    standardHeaders: true,
    legacyHeaders: false,
  });

  // 🛡️ ЗАЩИТА ОТ БОТОВ: 2. Проверка секретного ключа (API Key)
  const validateApiKey = (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const apiKey = req.headers["x-api-key"];
    const serverSecret = process.env.VITE_API_SECRET || "default_secret_key_123";

    if (!apiKey || apiKey !== serverSecret) {
      return res.status(403).json({ error: "Доступ заблокирован: Неверный API ключ." });
    }
    next();
  };

  // Эндпоинт для анализа чатов
  app.post("/api/v1/webhooks/chats", apiLimiter, validateApiKey, (req, res) => {
    const { messages } = req.body;
    
    console.log("Analyzing chat messages:", messages);

    // Здесь должна быть логика вызова AI (Gemini/другое)
    // Пока возвращаем имитацию успешного анализа
    setTimeout(() => {
      res.json({
        status: "success",
        kpis: {
          fcr: 94.5,
          empathy: 9.1,
          compliance: 98.2,
          car: 2.8
        },
        causal_feedback: "AI Инсайт: Оператор отлично справился с возражениями пациента."
      });
    }, 1500);
  });

  // Настройка Vite middleware для разработки
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
    console.log("🛡️ Bot protection (rate-limit) active on /api/*");
  });
}

startServer();
