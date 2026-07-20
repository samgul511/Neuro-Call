import express from "express";
import path from "path";
import rateLimit from "express-rate-limit";
import fs from "fs";
import dotenv from "dotenv";
import { DIALOGUE_SYSTEM_PROMPT } from "./prompts/dialoguePrompt";
import { PERSONAS, buildSimulationPrompt } from "./prompts/simulationPrompt";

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
      patientName: null,
    };
  }

  if (fs.existsSync(HISTORY_FILE)) {
    try {
      analysisHistory = JSON.parse(fs.readFileSync(HISTORY_FILE, "utf-8"));
      console.log(
        `Loaded ${analysisHistory.length} items from persistent history:`,
        HISTORY_FILE,
      );
    } catch (err) {
      console.error(
        "Error loading persistent history file, starting empty:",
        err,
      );
    }
  } else {
    console.log("No persistent history file found, initializing empty.");
  }

  const saveHistory = () => {
    try {
      fs.writeFileSync(
        HISTORY_FILE,
        JSON.stringify(analysisHistory, null, 2),
        "utf-8",
      );
      console.log(
        `Successfully saved ${analysisHistory.length} items to persistent history.`,
      );
    } catch (err) {
      console.error("Error saving persistent history:", err);
    }
  };

  const getRuDateTime = () => {
    const now = new Date();
    return {
      date: now.toLocaleDateString("ru-RU"),
      time: now.toLocaleTimeString("ru-RU", {
        hour: "2-digit",
        minute: "2-digit",
      }),
      iso: now.toISOString(),
    };
  };

  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
  });

  // Вспомогательная функция для офлайн диалоговой системы
  function getOfflineDialogueReply(text: string, state: any) {
    const userText = text.toLowerCase().trim();
    const hasWords = (words: string[]) =>
      words.some((word) => userText.includes(word));

    const cloneState = {
      step: state.step || "greeting",
      specialist: state.specialist || null,
      complaints: state.complaints || null,
      selected_time: state.selected_time || null,
      patient_name: state.patient_name || null,
      agreed: !!state.agreed,
    };

    const emergencyKeywords = [
      "острая боль",
      "сильная боль",
      "задыхаюсь",
      "плохо",
      "сердце",
      "температура 40",
      "кровь",
      "умираю",
      "скорая",
      "травма",
      "сломал",
      "потеря сознания",
      "инсульт",
      "инфаркт",
    ];

    // 1. EMERGENCY CHECK
    const hasEmergency = emergencyKeywords.some((k) => userText.includes(k));
    if (hasEmergency) {
      cloneState.step = "emergency_advice";
      return {
        next_step: "emergency_advice",
        reply_text:
          "Внимание: ваше описание симптомов может указывать на состояние, требующее экстренной помощи. Пожалуйста, немедленно вызовите скорую помощь по номеру 103 или 112! Вы уже связались с экстренными службами?",
        updated_fields: cloneState,
      };
    }

    if (cloneState.step === "emergency_advice") {
      if (
        userText.includes("да") ||
        userText.includes("вызвал") ||
        userText.includes("вызван")
      ) {
        return {
          next_step: "emergency_advice",
          reply_text:
            "Это самое верное решение. Пожалуйста, дождитесь бригаду врачей. Мы будем рады видеть вас в нашей клинике для планового обследования позже. Могу ли я еще чем-то помочь?",
          updated_fields: cloneState,
        };
      } else {
        return {
          next_step: "emergency_advice",
          reply_text:
            "Ваше здоровье — главный приоритет. Пожалуйста, позвоните в скорую (103) прямо сейчас. Запись на плановый прием при таких симптомах может быть опасной потерей времени.",
          updated_fields: cloneState,
        };
      }
    }

    // 1.5 PRIORITY ALTERNATIVE BOOKING REQUEST
    const isAlternativeRequest =
      userText.includes("другой вариант") ||
      userText.includes("подешевле") ||
      userText.includes("дешевле") ||
      userText.includes("другого врача") ||
      userText.includes("другой врач") ||
      userText.includes("другую запись") ||
      userText.includes("другой день") ||
      userText.includes("другую дату") ||
      userText.includes("другое время");

    if (cloneState.step === "time" && isAlternativeRequest) {
      cloneState.agreed = false;
      return {
        next_step: "time",
        reply_text:
          "Могу предложить другого специалиста, другое время или другой ценовой диапазон. Что для вас предпочтительнее?",
        updated_fields: cloneState,
      };
    }

    // Cost and duration
    const isCostQuestion = hasWords([
      "цен",
      "стоим",
      "сколько стоит",
      "почем",
      "тариф",
    ]);
    const isPriceComplaint =
      isAlternativeRequest ||
      hasWords(["дорого", "почему так", "почему такая", "скидк", "снизить"]);
    const isDurationQuestion = hasWords([
      "длится",
      "длительность",
      "сколько по времени",
      "время приема",
      "продолжительность",
      "минут",
      "час",
    ]);

    if (isCostQuestion || isPriceComplaint || isDurationQuestion) {
      if (isPriceComplaint) {
        return {
          next_step: cloneState.step,
          reply_text:
            "Понимаю ваш вопрос. Первичный прием включает полноценную консультацию и детальный осмотр специалиста. При необходимости я могу подобрать другой вариант записи.",
          updated_fields: cloneState,
        };
      }
      if (isCostQuestion) {
        return {
          next_step: cloneState.step,
          reply_text:
            "Стоимость зависит от специалиста и вида приема. Подскажите, к какому врачу или на какую услугу вас интересует цена?",
          updated_fields: cloneState,
        };
      }
      if (isDurationQuestion) {
        return {
          next_step: cloneState.step,
          reply_text:
            "Продолжительность первичного приема обычно составляет от 30 до 60 минут в зависимости от специалиста и причины обращения.",
          updated_fields: cloneState,
        };
      }
    }

    // Think it over objection
    if (
      userText.includes("я подумаю") ||
      userText.includes("позже") ||
      userText.includes("надо посоветоваться")
    ) {
      return {
        next_step: cloneState.step,
        reply_text:
          "Конечно. Если потребуется, я позже помогу подобрать удобное время или специалиста.",
        updated_fields: cloneState,
      };
    }

    // Check reset dialogue on wantsReset
    const wantsReset = hasWords([
      "запис",
      "запиш",
      "хоч",
      "нужн",
      "надо к",
      "косметол",
      "неврол",
      "лор",
    ]);
    if (cloneState.step === "confirmed" && wantsReset) {
      cloneState.step = "greeting";
      cloneState.specialist = null;
      cloneState.complaints = null;
      cloneState.selected_time = null;
      cloneState.patient_name = null;
      cloneState.agreed = false;
    }

    // Specialist extraction from text
    const specialistsList = [
      "терапевт",
      "педиатр",
      "кардиолог",
      "невролог",
      "гастроэнтеролог",
      "эндокринолог",
      "уролог",
      "гинеколог",
      "дерматолог",
      "косметолог",
      "офтальмолог",
      "лор",
      "хирург",
      "ортопед",
    ];
    let foundSpec = null;
    for (const s of specialistsList) {
      if (userText.includes(s)) {
        foundSpec = s;
        break;
      }
    }
    // Synonyms and custom mappings
    if (!foundSpec) {
      if (
        userText.includes("ухо") ||
        userText.includes("нос") ||
        userText.includes("отит") ||
        userText.includes("горл")
      ) {
        foundSpec = "лор";
      } else if (
        userText.includes("глаз") ||
        userText.includes("офтальмолог")
      ) {
        foundSpec = "офтальмолог";
      } else if (
        userText.includes("косметол") ||
        userText.includes("родинк") ||
        userText.includes("удалить родинку") ||
        userText.includes("высыпан") ||
        userText.includes("кожа") ||
        userText.includes("акне")
      ) {
        foundSpec = "косметолог";
      } else if (
        userText.includes("неврол") ||
        userText.includes("спина") ||
        userText.includes("поясни") ||
        userText.includes("голова") ||
        userText.includes("мигрень") ||
        userText.includes("болит голов")
      ) {
        foundSpec = "невролог";
      } else if (
        userText.includes("живот") ||
        userText.includes("желудок") ||
        userText.includes("гастроэнтеролог")
      ) {
        foundSpec = "гастроэнтеролог";
      } else if (
        userText.includes("кардиолог") ||
        userText.includes("давление") ||
        userText.includes("пульс")
      ) {
        foundSpec = "кардиолог";
      }
    }

    if (foundSpec) {
      cloneState.specialist = foundSpec;
    }

    // Complaints extraction
    const isMoleRemoval =
      userText.includes("родинк") ||
      userText.includes("удалить родинку") ||
      userText.includes("родонк") ||
      userText.includes("бородав");
    const hasProvidedComplaints =
      isMoleRemoval ||
      hasWords([
        "высыпан",
        "постакне",
        "акне",
        "кожа",
        "пигмент",
        "морщин",
        "боль",
        "болит",
        "горло",
        "ухо",
        "нос",
        "отит",
        "кашель",
        "насморк",
        "живот",
        "желудок",
        "спина",
        "поясниц",
        "температур",
      ]);

    if (hasProvidedComplaints) {
      cloneState.complaints = text.trim();
    }

    // Time slots choosing
    if (
      cloneState.step === "time" ||
      userText.includes("слот") ||
      userText.includes("время") ||
      userText.includes("10:") ||
      userText.includes("14:")
    ) {
      if (
        userText.includes("10") ||
        userText.includes("утра") ||
        userText.includes("первое")
      ) {
        cloneState.selected_time = "10:00";
        cloneState.agreed = true;
        cloneState.step = "name";
      } else if (
        userText.includes("14") ||
        userText.includes("30") ||
        userText.includes("второе") ||
        userText.includes("обед")
      ) {
        cloneState.selected_time = "14:30";
        cloneState.agreed = true;
        cloneState.step = "name";
      }
    }

    // FSM dialogues handling
    if (cloneState.step === "confirmed") {
      return {
        next_step: "confirmed",
        reply_text:
          "Благодарю за обращение в 'НейроМед'! Мы всегда готовы помочь вам и вашим близким. Всего вам доброго!",
        updated_fields: cloneState,
      };
    }

    // step = name
    if (cloneState.step === "name") {
      if (cloneState.patient_name) {
        cloneState.step = "confirmed";
        return {
          next_step: "confirmed",
          reply_text: `Отлично. Ваша запись подтверждена. Ждем вас завтра по адресу: ул. Медиков, д. 10. Если появятся дополнительные вопросы — я всегда помогу с организацией приема. Желаем здоровья!`,
          updated_fields: cloneState,
        };
      }
      const looksLikeQuestionOrStatement =
        userText.includes("?") ||
        hasWords([
          "стоит",
          "дорого",
          "почему",
          "сколько",
          "цена",
          "стоимость",
          "адрес",
          "врач",
          "когда",
          "время",
          "запис",
          "зачем",
          "скидк",
        ]);
      const words = text.trim().split(/\s+/);
      if (
        words.length >= 1 &&
        !looksLikeQuestionOrStatement &&
        !userText.includes("записать") &&
        !userText.includes("хочу") &&
        !userText.includes("прием")
      ) {
        cloneState.patient_name = text.trim();
        cloneState.step = "confirmed";
        const spec = cloneState.specialist || "терапевт";
        const time = cloneState.selected_time || "10:00";
        return {
          next_step: "confirmed",
          reply_text: `Спасибо. Предварительная запись создана.\n\nСпециалист: ${spec}\nДата: Завтра\nВремя: ${time}\nПациент: ${text.trim()}\n\nАдминистратор свяжется с вами для подтверждения.`,
          updated_fields: cloneState,
        };
      } else {
        return {
          next_step: "name",
          reply_text:
            "Мне необходимо ваше полное имя для корректного резервирования времени. Могли бы вы назвать его полностью?",
          updated_fields: cloneState,
        };
      }
    }

    // step = time
    if (cloneState.step === "time") {
      if (cloneState.selected_time) {
        cloneState.step = "name";
        return {
          next_step: "name",
          reply_text: `Договорились. Записываю вас на завтра в ${cloneState.selected_time}. Первичный прием стоит 2500 рублей. Назовите, пожалуйста, ваше ФИО.`,
          updated_fields: cloneState,
        };
      } else {
        return {
          next_step: "time",
          reply_text:
            "На завтра доступны только 10:00 или 14:30. Также я могу подобрать специалиста в другом ценовом диапазоне или на другой день, если это будет удобнее.",
          updated_fields: cloneState,
        };
      }
    }

    // If both specialist and complaints are known
    if (cloneState.specialist && cloneState.complaints) {
      cloneState.step = "time";
      return {
        next_step: "time",
        reply_text: `Понимаю вас. С такими симптомами профильно помогает наш ${cloneState.specialist}. На завтра у нас есть свободные окна: в 10:00 утром и в 14:30. Какое время вам было бы удобнее?`,
        updated_fields: cloneState,
      };
    }

    // If specialist only is known
    if (cloneState.specialist && !cloneState.complaints) {
      cloneState.step = "complaints";
      return {
        next_step: "complaints",
        reply_text: `Поняла вас. Подскажите, пожалуйста, что именно вас беспокоит?`,
        updated_fields: cloneState,
      };
    }

    // Default fallback - ask for specialist
    cloneState.step = "specialist";
    const hasGreeting =
      userText.includes("привет") ||
      userText.includes("здравствуй") ||
      userText.includes("добрый день") ||
      userText.includes("добрый вечер");
    if (hasGreeting) {
      return {
        next_step: "specialist",
        reply_text:
          "Здравствуйте! Подскажите, пожалуйста, к какому специалисту вы хотите записаться или что конкретно вас беспокоит?",
        updated_fields: cloneState,
      };
    }

    return {
      next_step: "specialist",
      reply_text:
        "Здравствуйте! Вас приветствует регистратура клиники 'НейроМед'. Подскажите, пожалуйста, к какому специалисту вы хотите записаться или что конкретно вас беспокоит?",
      updated_fields: cloneState,
    };
  }

  // Единый контроллер диалога
  app.post("/api/v1/dialogue/reply", async (req, res) => {
    try {
      const { text, history = [], state = {} } = req.body;
      if (!text) {
        return res
          .status(400)
          .json({ error: "Missing required parameter 'text'" });
      }

      console.log("[DIALOGUE CONTROLLER] User input:", text, "State:", state);

      const proxyApiKey = process.env.PROXYAPI_KEY || process.env.PROXY_API_KEY;
      if (proxyApiKey) {
        try {
          const systemPrompt = DIALOGUE_SYSTEM_PROMPT;

          const userPrompt = `Текущая реплика пациента: "${text}"
История переписки: ${JSON.stringify(history)}
current_state перед репликой: ${JSON.stringify(state)}`;

          const response = await fetch(
            "https://openai.api.proxyapi.ru/v1/chat/completions",
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${proxyApiKey}`,
              },
              body: JSON.stringify({
                model: "gemini/gemini-2.5-flash",
                messages: [
                  { role: "system", content: systemPrompt },
                  { role: "user", content: userPrompt },
                ],
                response_format: { type: "json_object" },
                temperature: 0.1,
              }),
            },
          );

          if (!response.ok) {
            const errBody = await response.text().catch(() => "<no body>");
            throw new Error(
              `ProxyAPI HTTP ${response.status}: ${errBody.slice(0, 500)}`,
            );
          }
          {
            const raw = await response.json();
            const content = raw.choices?.[0]?.message?.content;
            if (content) {
              const parsed = JSON.parse(content.trim());
              console.log("[DIALOGUE CONTROLLER] LLM Output:", parsed);
              return res.json({
                next_step: parsed.next_step,
                reply_text: parsed.reply_text,
                updated_fields: {
                  specialist:
                    parsed.updated_fields?.specialist || state.specialist,
                  complaints:
                    parsed.updated_fields?.complaints || state.complaints,
                  selected_time:
                    parsed.updated_fields?.selected_time || state.selected_time,
                  patient_name:
                    parsed.updated_fields?.patient_name || state.patient_name,
                  agreed:
                    parsed.updated_fields?.agreed !== undefined
                      ? parsed.updated_fields.agreed
                      : state.agreed,
                },
              });
            }
          }
          console.error(
            "[DIALOGUE CONTROLLER] ProxyAPI returned no content, using offline fallback",
          );
        } catch (llmErr) {
          console.error(
            "[DIALOGUE CONTROLLER] Error during ProxyAPI processing, using offline fallback:",
            llmErr,
          );
        }
      }

      // Offline rule fallback
      const offlineResult = getOfflineDialogueReply(text, state);
      return res.json(offlineResult);
    } catch (err: any) {
      console.error("[DIALOGUE CONTROLLER SYSTEM ERROR]", err);
      res.status(500).json({ error: err.message || "Internal server error" });
    }
  });

  // Генерация симулированного диалога со случайной персоной пациента
  app.post("/api/v1/simulation/generate", async (req, res) => {
    try {
      const proxyApiKey = process.env.PROXYAPI_KEY || process.env.PROXY_API_KEY;
      if (!proxyApiKey) {
        return res
          .status(503)
          .json({ error: "PROXYAPI_KEY is not configured" });
      }

      const personaNames = Object.keys(PERSONAS);
      const requested = req.body?.persona;
      const personaName =
        requested && PERSONAS[requested]
          ? requested
          : personaNames[Math.floor(Math.random() * personaNames.length)];

      console.log(`[SIMULATION] Generating dialogue, persona: ${personaName}`);

      const response = await fetch(
        "https://openai.api.proxyapi.ru/v1/chat/completions",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${proxyApiKey}`,
          },
          body: JSON.stringify({
            model: "gemini/gemini-2.5-flash",
            messages: [
              {
                role: "system",
                // Раздел «7. ФОРМАТ ОТВЕТА» (служебный JSON) в симуляции не
                // нужен — иначе ассистент вставляет JSON вместо живой реплики
                content:
                  buildSimulationPrompt(
                    DIALOGUE_SYSTEM_PROMPT.split("# 7. ФОРМАТ ОТВЕТА")[0],
                    PERSONAS[personaName],
                  ) +
                  "\n\nВАЖНО: content каждого сообщения — обычная устная реплика. Никакого JSON и служебных полей внутри content.",
              },
              {
                role: "user",
                content:
                  "Сгенерируй диалог. Пациент звонит в регистратуру клиники «НейроМед».",
              },
            ],
            response_format: { type: "json_object" },
            temperature: 0.9,
          }),
        },
      );

      if (!response.ok) {
        const errBody = await response.text().catch(() => "<no body>");
        throw new Error(
          `ProxyAPI HTTP ${response.status}: ${errBody.slice(0, 500)}`,
        );
      }

      const raw = await response.json();
      const content = raw.choices?.[0]?.message?.content;
      if (!content) throw new Error("No content from ProxyAPI");

      const parsed = JSON.parse(content.trim());
      if (!Array.isArray(parsed.messages) || parsed.messages.length === 0) {
        throw new Error("Simulation returned no messages");
      }

      // user/assistant → patient/operator (формат виджета и анализа)
      const messages = parsed.messages.map((m: any) => ({
        role: m.role === "assistant" ? "operator" : "patient",
        content: String(m.content || ""),
      }));

      console.log(
        `[SIMULATION] Generated ${messages.length} messages (${personaName})`,
      );
      return res.json({ persona: personaName, messages });
    } catch (err: any) {
      console.error("[SIMULATION ERROR]", err);
      res.status(500).json({ error: err.message || "Simulation failed" });
    }
  });

  // Новый NLU эндпоинт через ProxyAPI (OpenAI-совместимый)
  app.post("/api/v1/nlu/parse", async (req, res) => {
    try {
      const { text, stage } = req.body;
      if (!text) {
        return res
          .status(400)
          .json({ error: "Missing required parameter 'text'" });
      }

      // Использование PROXYAPI_KEY или PROXY_API_KEY
      const proxyApiKey = process.env.PROXYAPI_KEY || process.env.PROXY_API_KEY;
      if (!proxyApiKey) {
        console.warn(
          "[NLU API] PROXYAPI_KEY is not defined. Falling back to offline logic.",
        );
        return res.json({
          intent: "",
          specialist: null,
          complaints: null,
          agreed_to_booking: false,
          selected_time: null,
          patient_name: null,
          confidence: 0.0,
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

      const response = await fetch(
        "https://openai.api.proxyapi.ru/v1/chat/completions",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${proxyApiKey}`,
          },
          body: JSON.stringify({
            model: "gemini/gemini-2.0-flash",
            messages: [
              {
                role: "system",
                content:
                  "Ты — высокоточный NLU-модуль для клиники 'НейроМед'. Твоя цель — классифицировать изречение пациента и извлечь сущности.",
              },
              { role: "user", content: prompt },
            ],
            response_format: { type: "json_object" },
            temperature: 0.1,
          }),
        },
      );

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
        specialist:
          parsed.specialist && parsed.specialist !== ""
            ? parsed.specialist.toLowerCase().trim()
            : null,
        complaints:
          parsed.complaints && parsed.complaints !== ""
            ? parsed.complaints.trim()
            : null,
        agreed_to_booking: !!parsed.agreed_to_booking,
        selected_time:
          parsed.selected_time && parsed.selected_time !== ""
            ? parsed.selected_time.trim()
            : null,
        patient_name:
          parsed.patient_name && parsed.patient_name !== ""
            ? parsed.patient_name.trim()
            : null,
        confidence:
          typeof parsed.confidence === "number" ? parsed.confidence : 0.0,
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
        error: error.message || String(error),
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
    message: {
      error: "Специальная защита: Слишком много запросов. Попробуйте позже.",
    },
    standardHeaders: true,
    legacyHeaders: false,
    validate: { trustProxy: false }, // Отключаем проверку, так как мы уже настроили trust proxy
  });

  const validateApiKey = (
    req: express.Request,
    res: express.Response,
    next: express.NextFunction,
  ) => {
    const apiKey = req.headers["x-api-key"];
    const serverSecret =
      process.env.VITE_API_SECRET || "default_development_key";

    if (!apiKey || apiKey !== serverSecret) {
      return res
        .status(403)
        .json({ error: "Доступ заблокирован: Неверный API ключ." });
    }
    next();
  };

  app.post(
    "/api/v1/webhooks/telephony",
    apiLimiter,
    validateApiKey,
    (req, res) => {
      const { callId, source, transcript } = req.body;
      const { date, time, iso } = getRuDateTime();

      setTimeout(() => {
        const isReal = source?.includes("Real Mic");
        const result = {
          id:
            callId ||
            `C-${Math.random().toString(36).substr(2, 5).toUpperCase()}`,
          type: "call",
          operator: "Мария Garcia",
          patient: isReal ? "Вы (Тест-режим)" : "FZ-152",
          duration: isReal ? "Разговор окончен" : "3:45",
          timestamp: iso,
          date,
          time,
          kpis: {
            fcr: isReal ? 95 : 88,
            empathy: isReal ? 9.5 : 9.3,
            compliance: 100,
          },
          score: isReal ? 9.2 : 8.8,
          sentiment: "positive",
          causal_feedback: isReal
            ? `AI Инсайт: (Ваша речь) Голос распознан успешно через Browser STT. Тональность позитивная. Соблюдение скрипта: 100%.`
            : "AI Инсайт: (Звонок) Пациент был встревожен, но оператор быстро успокоил его.",
        };

        analysisHistory.push(result);
        saveHistory();
        res.json({ status: "success", ...result });
      }, 2000);
    },
  );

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
        causal_feedback:
          "AI Инсайт: Оператор отлично справился с возражениями пациента.",
      };

      analysisHistory.push(result);
      saveHistory();

      res.json({
        status: "success",
        ...result,
      });
    }, 1500);
  });

  const distPath = path.join(process.cwd(), "dist");
  const isProd =
    process.env.NODE_ENV === "production" &&
    fs.existsSync(path.join(distPath, "index.html"));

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
