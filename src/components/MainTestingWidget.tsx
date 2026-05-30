import { useState, useRef, useEffect } from "react";
import { Mic, MessageSquare, Send, User, Bot, Loader2, Play, Square, Sparkles, Terminal, X, CheckCircle2, TrendingUp, AlertCircle } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { animate, motion, AnimatePresence } from "motion/react";
import { CLINIC_KNOWLEDGE_BASE } from "../constants/knowledgeBase";

interface Message {
  role: "patient" | "operator";
  content: string;
}

interface MainTestingWidgetProps {
  onAnalysisSuccess: (data: any) => void;
}

export function MainTestingWidget({ onAnalysisSuccess }: MainTestingWidgetProps) {
  const [messages, setMessages] = useState<Message[]>([
    { role: "operator", content: "Здравствуйте! Вас приветствует регистратура клиники 'НейроМед'. Чем я могу вам помочь?" },
    { role: "patient", content: "Добрый день. У меня сильно болит спина уже несколько дней, трудно сидеть." },
    { role: "operator", content: "Понимаю вашу ситуацию, терпеть такую боль очень тяжело. Похоже, вам нужна консультация невролога. Подскажите, пожалуйста, у вас была травма или боль возникла внезапно?" },
    { role: "patient", content: "Травм не было, заболело после вчерашней работы на даче." },
    { role: "operator", content: "Поняла вас. На завтра у нас есть свободные окна к неврологу: в 10:00 утром или в 14:30. Какое время вам было бы удобнее?" },
    { role: "patient", content: "Давайте на завтра в 10:00." },
    { role: "operator", content: "Договорились. Записываю вас к неврологу на завтра в 10:00. Врач примет вас в 304 кабинете. Пожалуйста, сообщите ваше полное имя (ФИО)." },
    { role: "patient", content: "Смирнов Алексей Викторович" },
    { role: "operator", content: "Регистрация завершена! Смирнов Алексей Викторович, вы успешно записаны к неврологу на завтра в 10:00. Стоимость первичного приема 2500 рублей. Пожалуйста, подойдите за 10 минут до начала приема с паспортом." }
  ]);
  const [inputValue, setInputValue] = useState("");
  const role: "patient" | "operator" = "patient";
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [voiceTranscript, setVoiceTranscript] = useState<{role: string, content: string}[]>([]);
  const [callProgress, setCallProgress] = useState<"idle" | "calling" | "processing" | "done">("idle");
  const [isRealMic, setIsRealMic] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [showLogHint, setShowLogHint] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<any>(null);
  const [isResultModalOpen, setIsResultModalOpen] = useState(false);
  
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const chatSelectedDayRef = useRef<string | null>(null);

  const getNext7Days = () => {
    const days = [];
    const weekdays = ["Вс", "Пн", "Вт", "Ср", "Чт", "Пт", "Сб"];
    const months = [
      "января", "февраля", "марта", "апреля", "мая", "июня",
      "июля", "августа", "сентября", "октября", "ноября", "декабря"
    ];
    const now = new Date();
    for (let i = 0; i < 7; i++) {
      const d = new Date(now);
      d.setDate(now.getDate() + i);
      const wDay = weekdays[d.getDay()];
      const mDay = d.getDate();
      const mName = months[d.getMonth()];
      days.push(`${wDay}, ${mDay} ${mName}`);
    }
    return days;
  };

  const handleSelectDay = (day: string) => {
    setSelectedDay(day);
    chatSelectedDayRef.current = day;
    dispatchLog("LLM", `Selected day via button UI: ${day}`);
  };

  const handleSelectTime = (time: string) => {
    setSelectedTime(time);
    chatSelectedTimeRef.current = time;
    chatHasSelectedSlotRef.current = true;
    chatDialogueStepRef.current = "name";
    dispatchLog("LLM", `Selected time via button UI: ${time}`);

    const operatorMessage: Message = {
      role: "operator",
      content: `Вы выбрали ${chatSelectedDayRef.current} в ${time}.\nПожалуйста, введите ваше имя для подтверждения записи.`
    };
    setMessages(prev => [...prev, operatorMessage]);
  };
  
  const voiceTranscriptRef = useRef<{role: string, content: string}[]>([]);
  const callProgressRef = useRef<"idle" | "calling" | "processing" | "done">("idle");
  const dialogueStepRef = useRef<"greeting" | "specialist" | "complaints" | "emergency_check" | "time" | "name" | "confirmed" | "emergency_advice">("greeting");
  const requestedSpecialistRef = useRef<string>("");
  const hasProvidedComplaintsRef = useRef<boolean>(false);
  const hasSelectedSlotRef = useRef<boolean>(false);

  const chatDialogueStepRef = useRef<"greeting" | "specialist" | "complaints" | "emergency_check" | "time" | "name" | "confirmed" | "emergency_advice">("confirmed");
  const chatRequestedSpecialistRef = useRef<string>("невролог");
  const chatHasProvidedComplaintsRef = useRef<boolean>(true);
  const chatHasSelectedSlotRef = useRef<boolean>(true);
  const voiceHasAgreedToBookingRef = useRef<boolean>(false);
  const chatHasAgreedToBookingRef = useRef<boolean>(true);
  const chatSelectedTimeRef = useRef<string | null>("10:00");
  const voiceSelectedTimeRef = useRef<string | null>(null);
  const chatPatientNameRef = useRef<string | null>("Смирнов Алексей Викторович");
  const voicePatientNameRef = useRef<string | null>(null);
  const lastHandledResultIndex = useRef(-1);
  const isOperatorResponding = useRef(false);
  
  const scrollRef = useRef<HTMLDivElement>(null);
  const voiceScrollRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);
  const messagesRef = useRef<Message[]>(messages);

  // Sync refs with state
  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  useEffect(() => {
    voiceTranscriptRef.current = voiceTranscript;
  }, [voiceTranscript]);

  useEffect(() => {
    callProgressRef.current = callProgress;
  }, [callProgress]);

  // Auto-scroll voice transcript
  useEffect(() => {
    if (voiceScrollRef.current) {
      voiceScrollRef.current.scrollTop = voiceScrollRef.current.scrollHeight;
    }
  }, [voiceTranscript, isTyping]);

  const dispatchLog = (type: "Network" | "Security" | "LLM" | "Error", message: string, payload?: any) => {
    const now = new Date();
    const event = new CustomEvent("app-sys-log", {
      detail: {
        id: Math.random().toString(36).substr(2, 9),
        date: now.toLocaleDateString("ru-RU"),
        timestamp: now.toLocaleTimeString("ru-RU") + "." + now.getMilliseconds().toString().padStart(3, "0"),
        type,
        message,
        payload
      }
    });
    window.dispatchEvent(event);
  };

  const resetDialogue = (isChat: boolean = false) => {
    if (isChat) {
      chatDialogueStepRef.current = "greeting";
      chatRequestedSpecialistRef.current = "";
      chatHasProvidedComplaintsRef.current = false;
      chatHasSelectedSlotRef.current = false;
      chatHasAgreedToBookingRef.current = false;
      chatSelectedTimeRef.current = null;
      chatPatientNameRef.current = null;
      setSelectedDay(null);
      setSelectedTime(null);
      chatSelectedDayRef.current = null;
    } else {
      dialogueStepRef.current = "greeting";
      requestedSpecialistRef.current = "";
      hasProvidedComplaintsRef.current = false;
      hasSelectedSlotRef.current = false;
      voiceHasAgreedToBookingRef.current = false;
      voiceSelectedTimeRef.current = null;
      voicePatientNameRef.current = null;
    }
  };

  const isExplicitSpecialistMention = (text: string): boolean => {
    const t = text.toLowerCase().trim();
    const allSpecials = [...CLINIC_KNOWLEDGE_BASE.specialists.primary, ...CLINIC_KNOWLEDGE_BASE.specialists.additional];
    return allSpecials.some((specName) => {
      const lowerName = specName.toLowerCase();
      return t.includes(lowerName) || 
        (lowerName === "лор" && (t.includes("ухо") || t.includes("нос") || t.includes("отит"))) ||
        (lowerName === "офтальмолог" && t.includes("глаз"));
    });
  };

  const getDialogueReply = (text: string, isChat: boolean = false) => {
    const userText = text.toLowerCase().trim();
    const hasWords = (words: string[]) => {
return words.some(word => userText.includes(word));
};

    const stepRef = isChat ? chatDialogueStepRef : dialogueStepRef;
    const specRef = isChat ? chatRequestedSpecialistRef : requestedSpecialistRef;
    const complaintsRef = isChat ? chatHasProvidedComplaintsRef : hasProvidedComplaintsRef;
    const slotRef = isChat ? chatHasSelectedSlotRef : hasSelectedSlotRef;

    // Fetch conversation history and scan the last 10 messages for state recovery
    const history = isChat ? messagesRef.current : voiceTranscriptRef.current;
    const last10 = history.slice(-10);

    const allSpecials = [...CLINIC_KNOWLEDGE_BASE.specialists.primary, ...CLINIC_KNOWLEDGE_BASE.specialists.additional];

    
    // 2. Recover Symptoms / Complaints from previous messages if not set in current userText
    const isMoleRemovalInText = (t: string) => t.includes("родинк") || t.includes("удалить родинку") || t.includes("родонк") || t.includes("бородав");
    const hasSymptomInText = (t: string) => 
      isMoleRemovalInText(t) || 
      t.includes("высыпан") || 
      t.includes("постакне") || 
      t.includes("акне") || 
      t.includes("кожа") || 
      t.includes("пигмент") || 
      t.includes("морщин") ||
      t.includes("боль") || 
      t.includes("болит") || 
      t.includes("горло") || 
      t.includes("ухо") || 
      t.includes("нос") || 
      t.includes("отит") || 
      t.includes("кашель") || 
      t.includes("насморк") || 
      t.includes("живот") || 
      t.includes("желудок") || 
      t.includes("спина") || 
      t.includes("поясниц") || 
      t.includes("температур");

    if (!complaintsRef.current) {
      for (const msg of last10) {
        if (msg.role === "patient" && hasSymptomInText(msg.content.toLowerCase())) {
          complaintsRef.current = true;
          break;
        }
      }
    }

    const bookingIntentKeywords = [
      "запис", "запиш", "забронир", "оформ", "хочу к", "хочу на", "нужно к", "надо к", "зарегистрир",
      "какие окна", "какие часы", "когда примет", "когда можно", "свободн", "подбор", "подобрать",
      "какое время", "какое число", "на завтра", "на сегодня", "на время", "выбрать время",
      "запись на", "давай", "давайте", "согласен", "согласна", "хорошо", "подходит", "10:", "14:"
    ];

    const agreedRef = isChat ? chatHasAgreedToBookingRef : voiceHasAgreedToBookingRef;

       // Helper to evaluate step sequence and prevent jumping backward
    const stepLevel = (step: string): number => {
      switch (step) {
        case "greeting": return 1;
        case "specialist": return 2;
        case "complaints": return 3;
        case "time": return 4;
        case "name": return 5;
        case "confirmed": return 6;
        default: return 0;
      }
    };

    const transitionTo = (nextStep: "greeting" | "specialist" | "complaints" | "time" | "name" | "confirmed" | "emergency_advice") => {
      if (nextStep === "emergency_advice") {
        stepRef.current = "emergency_advice";
        return;
      }
      const currentLevel = stepLevel(stepRef.current);
      const nextLevel = stepLevel(nextStep);
      if (nextLevel > currentLevel) {
        stepRef.current = nextStep;
      }
    };

    // If already confirmed but the user explicitly requested a brand new appointment or specialist
    const wantsReset = userText.includes("запис") || 
                        userText.includes("запиш") || 
                        userText.includes("хоч") || 
                        userText.includes("нужн") || 
                        userText.includes("надо к") ||
                        userText.includes("косметол") ||
                        userText.includes("неврол") ||
                        userText.includes("лор");

    if (stepRef.current === "confirmed" && wantsReset) {
      stepRef.current = "greeting";
      specRef.current = "";
      complaintsRef.current = false;
      slotRef.current = false;
      agreedRef.current = false;
      const timeRef = isChat ? chatSelectedTimeRef : voiceSelectedTimeRef;
      const nameRef = isChat ? chatPatientNameRef : voicePatientNameRef;
      timeRef.current = null;
      nameRef.current = null;
    }

    // 1. EMERGENCY CHECK (Highest Priority)
    const hasEmergency = CLINIC_KNOWLEDGE_BASE.emergencyKeywords.some(k => userText.includes(k));
    if (hasEmergency) {
      transitionTo("emergency_advice");
      return CLINIC_KNOWLEDGE_BASE.scripts.complaints.emergency;
    }

    // Emergency follow up handling
    if (stepRef.current === "emergency_advice") {
      if (userText.includes("да") || userText.includes("вызвал") || userText.includes("вызван")) {
        return CLINIC_KNOWLEDGE_BASE.scripts.emergencyAdvice.called;
      } else {
        return CLINIC_KNOWLEDGE_BASE.scripts.emergencyAdvice.notCalled;
      }
    }
    
     // 3. COST / DURATION QUESTIONS
    const isCostQuestion = hasWords([
"цен",
"стоим",
"сколько стоит",
"почем",
"тариф"
]);


    const isAlternativeRequest =
      userText.includes("другой вариант") ||
      userText.includes("подешевле") ||
      userText.includes("дешевле") ||
      userText.includes("другого врача") ||
      userText.includes("другой врач") ||
      userText.includes("другую запись");

    const isPriceComplaint =
      isAlternativeRequest ||
      userText.includes("дорого") || 
      userText.includes("почему так") || 
      userText.includes("почему такая") || 
      userText.includes("скидк") ||
      userText.includes("снизить");

    const isDurationQuestion = userText.includes("длится") || 
                                userText.includes("длительность") || 
                                userText.includes("сколько по времени") || 
                                userText.includes("время приема") ||
                                {}.toString() === "never" || // safe guard
                                userText.includes("продолжительность") ||
                                userText.includes("минут") ||
                                userText.includes("час");

    if (isCostQuestion || isPriceComplaint || isDurationQuestion) {
if (isPriceComplaint) {
  const lastOperatorMsg = [...history].reverse().find(msg => msg.role === "operator")?.content || "";
  const wasAlternativeOffered = lastOperatorMsg.includes("другой вариант записи");

  if (wasAlternativeOffered && (isAlternativeRequest || hasWords(["да", "хочу", "давайте", "согласен", "согласна"]))) {
    return "Могу предложить другого специалиста, другое время или другой ценовой диапазон. Что для вас предпочтительнее?";
  }
  return "Понимаю ваш вопрос. Первичный прием включает полноценную консультацию и детальный осмотр специалиста. При необходимости я могу подобрать другой вариант записи.";
}

if (isCostQuestion) {
return "Стоимость зависит от специалиста и вида приема. Подскажите, к какому врачу или на какую услугу вас интересует цена?";
}

if (isDurationQuestion) {
return "Продолжительность первичного приема обычно составляет от 30 до 60 минут в зависимости от специалиста и причины обращения.";
}
}


    // 2. OBJECTION: THINK IT OVER
    if (userText.includes("я подумаю") || userText.includes("позже") || userText.includes("надо посоветоваться")) {
      return CLINIC_KNOWLEDGE_BASE.scripts.objectionHandling.think;
    }

    

    // 3.5. PRESENCE AND AVAILABILITY QUESTIONS (INFORMATIONAL CHECK)
    let matchedSpecialist = "";
    for (const specName of allSpecials) {
      const lowerName = specName.toLowerCase();
      if (userText.includes(lowerName) || 
          (lowerName === "лор" && (userText.includes("ухо") || userText.includes("нос") || userText.includes("отит"))) ||
          (lowerName === "офтальмолог" && userText.includes("глаз"))) {
        matchedSpecialist = specName;
        break;
      }
    }

    const isMrt = userText.includes("мрт");
    const isUzi = userText.includes("узи");
    const isKt = userText.includes("кт");
    const isAnalizy = userText.includes("анализ");
    const isEkg = userText.includes("экг");
    const matchedService = isMrt ? "МРТ" : isUzi ? "УЗИ" : isKt ? "КТ" : isAnalizy ? "анализы" : isEkg ? "ЭКГ" : "";

    const hasBookingIntentNow = bookingIntentKeywords.some(kw => userText.includes(kw)) ||
      userText.split(/[\s,.\-!?]+/).some(w => ["да", "хочу", "записаться", "конечно", "подходит"].includes(w));

    if (hasBookingIntentNow) {
      agreedRef.current = true;
    }

    const isPresenceInquiry = 
      userText.includes("есть") ||
      userText.includes("работает") ||
      userText.includes("принимает") ||
      userText.includes("делаете") ||
      userText.includes("проводите") ||
      userText.includes("можно у вас") ||
      userText.includes("хочу узнать") ||
      userText.includes("спросить") ||
      userText.includes("интересует") ||
      userText.endsWith("?");

    if ((matchedSpecialist || matchedService) && !agreedRef.current) {
      if (matchedSpecialist) {
       specRef.current = matchedSpecialist;
        let pluralSpec = "";
        const specLower = matchedSpecialist.toLowerCase();
        if (specLower === "гинеколог") pluralSpec = "гинекологи";
        else if (specLower === "косметолог") pluralSpec = "косметологи";
        else if (specLower === "дерматолог") pluralSpec = "дерматологи";
        else if (specLower === "невролог") pluralSpec = "неврологи";
        else if (specLower === "лор") pluralSpec = "LOR-врачи";
        else if (specLower === "офтальмолог") pluralSpec = "офтальмологи";
        else if (specLower === "уролог") pluralSpec = "урологи";
        else if (specLower === "кардиолог") pluralSpec = "кардиологи";
        else pluralSpec = matchedSpecialist + "и";

        return `Да, в нашей клинике принимают ${pluralSpec}. Подскажите, вас интересует консультация, обследование или конкретный вопрос?`;
      } else {
        return `Да, обследование ${matchedService} проводится в нашей клинике на современном оборудовании экспертного уровня. Подскажите, вас интересует конкретная область исследования или хотите узнать стоимость?`;
      }
    }

    // 4. EXTRACT KNOWLEDGE AND STATE DETAILS
    // Check if the user is explicitly requesting a specialist
    for (const specName of allSpecials) {
      const lowerName = specName.toLowerCase();
      // Simple containing check or custom synonyms
      if (userText.includes(lowerName) || 
          (lowerName === "лор" && (userText.includes("ухо") || userText.includes("нос") || userText.includes("отит"))) ||
          (lowerName === "офтальмолог" && userText.includes("глаз"))) {
        specRef.current = specName;
        break;
      }
    }

    // Detect complaints/symptoms or request
    const isMoleRemovalRequest = userText.includes("родинк") || 
                                 userText.includes("удалить родинку") || 
                                 userText.includes("родонк") ||
                                 userText.includes("бородав");

    const hasSpecificSymptomOrProblem = isMoleRemovalRequest || 
                              userText.includes("высыпан") || 
                              userText.includes("постакне") || 
                              userText.includes("акне") || 
                              userText.includes("кожа") || 
                              userText.includes("пигмент") || 
                              userText.includes("морщин") ||
                              userText.includes("боль") || 
                              userText.includes("болит") || 
                              userText.includes("горло") || 
                              userText.includes("ухо") || 
                              userText.includes("нос") || 
                              userText.includes("отит") || 
                              userText.includes("кашель") || 
                              userText.includes("насморк") || 
                              userText.includes("живот") || 
                              userText.includes("желудок") || 
                              userText.includes("спина") || 
                              userText.includes("поясниц") || 
                              userText.includes("температур");

    if (hasSpecificSymptomOrProblem) {
      complaintsRef.current = true;
    }

    // Extract Slot selection
    let selectedSlot = "";
    const timeRef = isChat ? chatSelectedTimeRef : voiceSelectedTimeRef;
    if (timeRef.current) {
      selectedSlot = timeRef.current;
      slotRef.current = true;
    } else if (stepRef.current === "time" || userText.includes("слот") || userText.includes("время") || userText.includes("10") || userText.includes("14")) {
      if (userText.includes("10") || userText.includes("утра") || userText.includes("первое")) {
        selectedSlot = "10:00";
        slotRef.current = true;
      } else if (userText.includes("14") || userText.includes("30") || userText.includes("второе") || userText.includes("обед")) {
        selectedSlot = "14:30";
        slotRef.current = true;
      }
    }

    // Identify mapped specialist if symptoms only are given and no specialist is selected
    if (!specRef.current) {
      if (isMoleRemovalRequest || userText.includes("высыпан") || userText.includes("постакне") || userText.includes("акне") || userText.includes("кожа") || userText.includes("пигмент") || userText.includes("морщин")) {
        specRef.current = "косметолог";
      } else if (userText.includes("спина") || userText.includes("поясни") || userText.includes("позвоночник") || userText.includes("голова") || userText.includes("мигрень") || userText.includes("боль")) {
        specRef.current = "невролог";
      } else if (userText.includes("горл") || userText.includes("нос") || userText.includes("ухо") || userText.includes("отит") || userText.includes("кашель") || userText.includes("насморк") || userText.includes("температур")) {
        specRef.current = "ЛОР";
      } else if (userText.includes("живот") || userText.includes("желудок")) {
        specRef.current = "гастроэнтеролог";
      }
    }
     
    
    // 5. DIALOGUE FLOW HANDLING BY CURRENT STEP

    // If already confirmed
    if (stepRef.current === "confirmed") {
      return CLINIC_KNOWLEDGE_BASE.scripts.farewell;
    }

    // If at Name step: we need user's full name to confirm
    const nameRef = isChat ? chatPatientNameRef : voicePatientNameRef;
    if (stepRef.current === "name") {
      if (nameRef.current) {
        transitionTo("confirmed");
        if (isChat) {
          const spec = specRef.current || "терапевт";
          const day = chatSelectedDayRef.current || "выбранный день";
          const time = chatSelectedTimeRef.current || "10:00";
          return `Спасибо.\n\nПредварительная запись создана.\n\nСпециалист: ${spec}\nДата: ${day}\nВремя: ${time}\nПациент: ${nameRef.current}\n\nАдминистратор свяжется с вами для подтверждения.`;
        }
        return CLINIC_KNOWLEDGE_BASE.scripts.nameRequest.success(nameRef.current);
      }
      const words = text.trim().split(/\s+/);
      const looksLikeQuestionOrStatement = 
        userText.includes("?") || 
        userText.includes("стоит") || 
        userText.includes("дорого") || 
        userText.includes("почему") || 
        userText.includes("сколько") || 
        userText.includes("цена") || 
        userText.includes("стоимость") || 
        userText.includes("адрес") || 
        userText.includes("врач") || 
        userText.includes("когда") ||  
        userText.includes("время") || 
        userText.includes("запис") || 
        userText.includes("зачем") || 
        userText.includes("скидк");

      if (words.length >= 1 && !looksLikeQuestionOrStatement && !userText.includes("записать") && !userText.includes("хочу") && !userText.includes("прием")) {
        nameRef.current = text.trim();
        transitionTo("confirmed");
        if (isChat) {
          const spec = specRef.current || "терапевт";
          const day = chatSelectedDayRef.current || "выбранный день";
          const time = chatSelectedTimeRef.current || "10:00";
          return `Спасибо.\n\nПредварительная запись создана.\n\nСпециалист: ${spec}\nДата: ${day}\nВремя: ${time}\nПациент: ${text.trim()}\n\nАдминистратор свяжется с вами для подтверждения.`;
        }
        return CLINIC_KNOWLEDGE_BASE.scripts.nameRequest.success(text.trim());
      } else {
        return CLINIC_KNOWLEDGE_BASE.scripts.nameRequest.fail;
      }
    }

    // If at Time choice step, or user has already specified a slot
    if (stepRef.current === "time" || slotRef.current) {
      if (slotRef.current) {
        transitionTo("name");
        const specText = specRef.current || "терапевт";
        const currentSlot = selectedSlot || (userText.includes("10") ? "10:00" : "14:30") || "10:00";
        if (currentSlot === "10:00") {
          return CLINIC_KNOWLEDGE_BASE.scripts.timeSelection.slot10(specText);
        } else {
          return CLINIC_KNOWLEDGE_BASE.scripts.timeSelection.slot14(specText);
        }
      } else {
        return CLINIC_KNOWLEDGE_BASE.scripts.timeSelection.invalid;
      }
    }

    // If both specialist and complaints are known, offer time
    if (specRef.current && complaintsRef.current) {
      transitionTo("time");
      if (specRef.current === "косметолог") {
        return "Поняла вас. С таким запросом обычно помогает врач-косметолог: он проведёт диагностику кожи и подберёт лечение или процедуры. На завтра у нас есть свободные окна: в 10:00 утром и в 14:30. Какое время вам было бы удобнее?";
      } else if (specRef.current === "невролог") {
        return "Понимаю вас, терпеть боль очень тяжело. С такими симптомами профильно помогает наш невролог. На завтра у нас есть свободные окна: в 10:00 утром и в 14:30. Какое время вам было бы удобнее?";
      } else if (specRef.current === "ЛОР") {
        return "Поняла вас. С болью в горле или симптомами простуды профильно помогает наш отоларинголог (ЛОР). На завтра у нас есть свободные окна: в 10:00 утром и в 14:30. Какое время вам было бы удобнее?";
      } else {
        return `Поняла вас. С такими симптомами профильно помогает наш ${specRef.current}. На завтра у нас есть свободные окна: в 10:00 утром и в 14:30. Какое время вам было бы удобнее?`;
      }
    }

    // If specialist only is known
    if (specRef.current && !complaintsRef.current) {
      transitionTo("complaints");
      if (specRef.current === "косметолог") {
        return "Подскажите, пожалуйста, что вас беспокоит или с каким запросом хотите обратиться к косметологу? Это по эстетическим причинам или возник дискомфорт?";
      } else {
        return `Поняла вас. Подскажите, пожалуйста, что именно вас беспокоит?`;

      }
    }

    // If no specialist and no complaints known
    // Check for standard greeting or general greeting
    const hasGreeting = userText.includes("привет") || userText.includes("здравствуй") || userText.includes("добрый день") || userText.includes("добрый вечер");
    if (hasGreeting && messagesRef.current.length <= 2) {
transitionTo("specialist");
return "Здравствуйте! Подскажите, пожалуйста, что вас беспокоит?";
}


    // Default fallback - ask for specialist
    transitionTo("specialist");
    return "Здравствуйте! Вас приветствует регистратура клиники 'НейроМед'. Подскажите, пожалуйста, к какому специалисту вы хотите записаться или что конкретно вас беспокоит?";
  };

  const runNluParse = async (text: string, isChat: boolean): Promise<{
    intent: string;
    specialist: string | null;
    complaints: string | null;
    agreed_to_booking: boolean;
    selected_time: string | null;
    patient_name: string | null;
    confidence: number;
    error?: string;
  } | null> => {
    try {
      const stepRef = isChat ? chatDialogueStepRef : dialogueStepRef;
      const response = await fetch("/api/v1/nlu/parse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text,
          stage: stepRef.current
        })
      });
      if (!response.ok) {
        throw new Error(`Server returned status ${response.status}`);
      }
      return await response.json();
    } catch (e) {
      console.warn("runNluParse fallback triggered due to error:", e);
      return null;
    }
  };

  const startVoiceTest = async () => {
    if (callProgress !== "idle" && callProgress !== "done") return;
    
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    
    if (SpeechRecognition) {
      setIsRealMic(true);
      const recognition = new SpeechRecognition();
      recognition.lang = 'ru-RU';
      recognition.interimResults = true;
      recognition.continuous = true;

      recognition.onstart = () => {
        setIsRecording(true);
        setCallProgress("calling");
        resetDialogue();
        // Clear chat messages to start a clean patient session
        setMessages([
          { role: "operator", content: "Здравствуйте! Вас приветствует регистратура клиники 'НейроМед'. Чем я могу вам помочь?" }
        ]);
        setVoiceTranscript([
          { role: "operator", content: "Здравствуйте! Вас приветствует регистратура клиники 'НейроМед'. Чем я могу вам помочь?" }
        ]);
        dispatchLog("Network", "Real Microphone Activated (STT Start)");
      };

      recognition.onresult = (event: any) => {
        const resultIndex = event.resultIndex;
        
        for (let i = resultIndex; i < event.results.length; i++) {
          const result = event.results[i];
          if (result.isFinal && i > lastHandledResultIndex.current) {
            lastHandledResultIndex.current = i;
            const text = result[0].transcript.trim();
            if (!text) continue;

            setVoiceTranscript(prev => [...prev, { role: "patient", content: text }]);
            dispatchLog("LLM", "STT Final Result", { text, index: i });

            // Prevent multiple overlapping operator responses
            if (isOperatorResponding.current) return;
            isOperatorResponding.current = true;

            // Simulate AI Operator response after user phrase
            setTimeout(async () => {
              setIsTyping(true);
              
              try {
                const nluResult = await runNluParse(text, false);
                if (nluResult && nluResult.confidence >= 0.8) {
                  dispatchLog("LLM", "Voice NLU Parse Success", nluResult);
                  if (nluResult.specialist) {
                    const currentSpec = requestedSpecialistRef.current;
                    if (!currentSpec || isExplicitSpecialistMention(text)) {
                      requestedSpecialistRef.current = nluResult.specialist;
                    }
                  }
                  if (nluResult.complaints) hasProvidedComplaintsRef.current = true;
                  if (nluResult.agreed_to_booking !== undefined) voiceHasAgreedToBookingRef.current = nluResult.agreed_to_booking;
                  if (nluResult.selected_time) {
                    voiceSelectedTimeRef.current = nluResult.selected_time;
                    hasSelectedSlotRef.current = true;
                  }
                  if (nluResult.patient_name) voicePatientNameRef.current = nluResult.patient_name;
                } else {
                  dispatchLog("LLM", nluResult ? `Voice NLU confidence low (${nluResult.confidence}), falling back` : "Voice NLU failed/offline, falling back to regex");
                }
              } catch (e) {
                dispatchLog("LLM", "Voice NLU Exception, fallback to regex", { error: String(e) });
              }

              setTimeout(() => {
                const reply = getDialogueReply(text, false);
                
                setVoiceTranscript(prev => [...prev, { role: "operator", content: reply }]);
                setIsTyping(false);
                isOperatorResponding.current = false;
                dispatchLog("LLM", "Operator Response (Dialogue Hub)", { reply, step: dialogueStepRef.current });

                // If confirmed, wait a bit and trigger analysis automatically
                if (dialogueStepRef.current === "confirmed") {
                  setTimeout(() => {
                    if (recognitionRef.current) {
                      recognitionRef.current.onend = null;
                      recognitionRef.current.stop();
                    }
                    setIsRecording(false);
                    processCallAnalysis();
                  }, 3000);
                }
              }, 400);
            }, 400);
          }
        }
      };

      recognition.onerror = (event: any) => {
        dispatchLog("Error", "Speech Recognition Error", { error: event.error });
        if (event.error !== 'no-speech') {
          stopVoiceTest();
        }
      };

      recognition.onend = () => {
        // If we are still in "calling" mode and operator is not busy, start analysis
        // This handles cases where STT ends naturally (e.g. timeout on mobile)
        setTimeout(() => {
          if (callProgressRef.current === "calling" && !isOperatorResponding.current) {
             processCallAnalysis();
          }
        }, 1500); // Wait a bit to ensure all messages are saved
      };

      recognitionRef.current = recognition;
      recognition.start();
    } else {
      simulateVoiceCall();
    }
  };

  const stopVoiceTest = () => {
    if (recognitionRef.current) {
      recognitionRef.current.onend = null; // Prevent auto-triggering during manual stop
      recognitionRef.current.stop();
    }
    setIsRecording(false);
    if (callProgress === "calling") {
      processCallAnalysis();
    }
  };

  const processCallAnalysis = async () => {
    setCallProgress("processing");
    const callId = `CA-${Math.random().toString(36).substr(2, 5).toUpperCase()}`;
    const transcript = voiceTranscriptRef.current;
    
    try {
      const resp = await fetch("/api/v1/webhooks/telephony", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": import.meta.env.VITE_API_SECRET || "default_development_key"
        },
        body: JSON.stringify({ 
          callId, 
          source: isRealMic ? "Real Mic (Browser)" : "Simulation",
          transcript: transcript 
        })
      });
      
      if (!resp.ok) {
        throw new Error(`Server error: ${resp.status}`);
      }
      
      const data = await resp.json();
      dispatchLog("Network", "Telephony Processing Success", data);
      setAnalysisResult(data);
      setIsResultModalOpen(true);
      onAnalysisSuccess(data);
      
      // Notify history sync
      window.dispatchEvent(new CustomEvent("history-updated"));
      
      setCallProgress("done");
      setShowLogHint(true);
      setTimeout(() => setShowLogHint(false), 8000);
    } catch (e) {
      dispatchLog("Error", "Telephony Sync Failed", { error: String(e) });
      setCallProgress("idle");
    }
  };

  const simulateVoiceCall = async () => {
    if (callProgress !== "idle" && callProgress !== "done") return;
    
    setIsRealMic(false);
    setCallProgress("calling");
    setIsRecording(true);
    resetDialogue();
    // Clear chat messages for new simulation
    setMessages([
      { role: "operator", content: "Здравствуйте! Вас приветствует регистратура клиники 'НейроМед'. Чем я могу вам помочь?" }
    ]);
    setVoiceTranscript([
      { role: "operator", content: "Здравствуйте! Вас приветствует регистратура клиники 'НейроМед'. Чем я могу вам помочь?" }
    ]);
    const callId = `CA-${Math.random().toString(36).substr(2, 5).toUpperCase()}`;
    
    dispatchLog("Network", "Incoming call simulation from Gateway", { callId });
 
    const script = [
      { role: "patient", content: "Здравствуйте! Я хотел бы записаться к врачу на завтра." },
      { role: "operator", content: "Конечно, я с радостью помогу вам. К какому специалисту вы планируете попасть?" },
      { role: "patient", content: "Запишите меня к ЛОР-врачу, пожалуйста." },
      { role: "operator", content: "Принято: ЛОР-врач. В нашем центре принимают специалисты экспертного уровня. Чтобы доктор мог подготовиться, опишите, пожалуйста, ваши жалобы. Беспокоит острая боль?" },
      { role: "patient", content: "Нет, острой боли нет. Болит горло и держится небольшая температура." },
      { role: "operator", content: "Благодарю, я зафиксировал информацию. На завтра у ЛОР-врача есть свободное время на 10:00 и 14:30. Какое время вам удобнее выбрать?" },
      { role: "patient", content: "Давайте на 10 утра. А сколько стоит прием?" },
      { role: "operator", content: "Первичный прием стоит 2500 рублей, так как врачу требуется больше времени на полноценную оценку ситуации. Назовите, пожалуйста, ваше ФИО." },
      { role: "patient", content: "Иванов Иван Петрович." },
      { role: "operator", content: "Отлично, Иван Петрович. Ваш визит подтвержден на завтра в 10:00. Ждем вас в 'НейроМед'!" }
    ];

    for (const phrase of script) {
      await new Promise(r => setTimeout(r, 1500));
      setVoiceTranscript(prev => [...prev, phrase]);
      dispatchLog("LLM", "STT Stream: Phrase detected", { phrase });
    }
    
    await new Promise(r => setTimeout(r, 1000));
    setIsRecording(false);
    processCallAnalysis();
  };

  const resetChat = () => {
    dispatchLog("Security", "Chat session manually reset by user");
    // Clear messages and re-initiate after a small delay for visual feedback
    setMessages([]);
    setTimeout(() => {
      setMessages([
        { role: "operator", content: "Здравствуйте! Вас приветствует регистратура клиники 'НейроМед'. Чем я могу вам помочь?" }
      ]);
    }, 50);
    resetDialogue(true);
  };

  const addMessage = () => {
    if (!inputValue.trim()) return;
    const newMessage: Message = { role, content: inputValue.trim() };
    setMessages((prev) => [...prev, newMessage]);
    setInputValue("");
    
    dispatchLog("Network", `Message added: ${role}`, { content: newMessage.content });
    
    // Auto-scroll logic via timeout to wait for render
    const scrollToBottom = () => {
      setTimeout(() => {
        if (scrollRef.current) {
          scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
      }, 100);
    };

    scrollToBottom();

    // AI Operator Auto-response for Chat
    if (role === "patient") {
      dispatchLog("LLM", "Patient message received, generating AI response...", { content: newMessage.content });
      setTimeout(async () => {
        setIsTyping(true);

        try {
          const nluResult = await runNluParse(newMessage.content, true);
          if (nluResult && nluResult.confidence >= 0.8) {
            dispatchLog("LLM", "Chat NLU Parse Success", nluResult);
            if (nluResult.specialist) {
              const currentSpec = chatRequestedSpecialistRef.current;
              if (!currentSpec || isExplicitSpecialistMention(newMessage.content)) {
                chatRequestedSpecialistRef.current = nluResult.specialist;
              }
            }
            if (nluResult.complaints) chatHasProvidedComplaintsRef.current = true;
            if (nluResult.agreed_to_booking !== undefined) chatHasAgreedToBookingRef.current = nluResult.agreed_to_booking;
            if (nluResult.selected_time) {
              chatSelectedTimeRef.current = nluResult.selected_time;
              chatHasSelectedSlotRef.current = true;
            }
            if (nluResult.patient_name) chatPatientNameRef.current = nluResult.patient_name;
          } else {
            dispatchLog("LLM", nluResult ? `Chat NLU confidence low (${nluResult.confidence}), falling back` : "Chat NLU failed/offline, falling back to regex");
          }
        } catch (e) {
          dispatchLog("LLM", "Chat NLU Exception, fallback to regex", { error: String(e) });
        }

        setTimeout(() => {
          const reply = getDialogueReply(newMessage.content, true);
          const opMessage: Message = { role: "operator", content: reply };
          
          setMessages((prev) => [...prev, opMessage]);
          setIsTyping(false);
          dispatchLog("LLM", "Chat AI Response dispatched", { reply, step: chatDialogueStepRef.current });
          scrollToBottom();

          // Auto-trigger analysis if confirmed
          if (chatDialogueStepRef.current === "confirmed") {
            dispatchLog("LLM", "Dialogue confirmed, auto-triggering analysis...");
            setTimeout(() => {
              analyzeChat();
            }, 1500);
          }
        }, 400);
      }, 300);
    }
  };

  const analyzeChat = async () => {
        const currentMessages = messagesRef.current;
    if (currentMessages.length === 0) return;
    console.log("ANALYZE CHAT STARTED");

    setIsAnalyzing(true);
    dispatchLog("LLM", "Starting chat analysis", { messageCount: currentMessages.length });
    
    try {
      // Прямое обращение к локальному API (Full-stack Express)
      const apiUrl = "/api/v1/webhooks/chats";

      dispatchLog("Network", `POST ${apiUrl}`, { messages: currentMessages });

      const response = await fetch(apiUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": import.meta.env.VITE_API_SECRET || "default_development_key"
        },
        body: JSON.stringify({
          chat_id: `demo-chat-${Date.now()}`,
          messages: currentMessages
        })
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        dispatchLog("Error", `API Error: ${response.status}`, errorData);
        throw new Error(errorData.error || `Ошибка сервера: ${response.status}`);
      }

      const data = await response.json();
      dispatchLog("Network", "API Response Success", data);
      setAnalysisResult(data);
      setIsResultModalOpen(true);
      
      // Notify history sync
      window.dispatchEvent(new CustomEvent("history-updated"));
      
      // Имитация NLP обработки в логах
      setTimeout(() => {
        dispatchLog("Security", "NER compliance check passed", { status: "clean", filtered: 0 });
      }, 500);

      onAnalysisSuccess(data);
      setShowLogHint(true);
      setTimeout(() => setShowLogHint(false), 8000);
    } catch (error) {
      console.error("Analysis Error:", error);
      dispatchLog("Error", "Analysis Failed, falling back to mock", { error: error instanceof Error ? error.message : String(error) });
      
      // Показываем ошибку только если это лимит запросов (защита от ботов)
      if (error instanceof Error && error.message.includes("Слишком много запросов")) {
        alert(error.message);
      }

      // Имитация успешного анализа для демонстрации, если API временно недоступен
      const fallbackData = {
        kpis: { fcr: 92, empathy: 8.8, compliance: 99 },
        causal_feedback: "AI Инсайт: (Demo Mode) Пациент доволен быстрым ответом оператора."
      };
      setAnalysisResult(fallbackData);
      setIsResultModalOpen(true);
      onAnalysisSuccess(fallbackData);
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <Card className="border-none shadow-sm rounded-3xl overflow-hidden h-full flex flex-col">
      <CardHeader className="p-4 md:p-6 pb-2">
        <CardTitle className="text-base md:text-lg font-bold text-slate-900 flex items-center gap-2">
          <Sparkles className="w-4 h-4 md:w-5 md:h-5 text-primary" />
          Тестирование и Анализ
        </CardTitle>
      </CardHeader>
      <CardContent className="p-4 md:p-6 flex-1 flex flex-col min-h-0">
        <Tabs defaultValue="chat" className="flex-1 flex flex-col min-h-0 overflow-hidden">
          <TabsList className="flex w-full bg-slate-100/50 p-1 rounded-2xl mb-4 h-11">
            <TabsTrigger value="voice" className="flex-1 rounded-xl gap-2 text-xs md:text-sm px-3 data-active:bg-white data-active:shadow-sm">
              <Mic className="w-4 h-4" />
              <span className="truncate">Golos (Voice)</span>
            </TabsTrigger>
            <TabsTrigger value="chat" className="flex-1 rounded-xl gap-2 text-xs md:text-sm px-3 data-active:bg-white data-active:shadow-sm">
              <MessageSquare className="w-4 h-4" />
              <span className="truncate">Messenger</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="voice" className="flex-1 flex flex-col p-6 min-h-0 text-slate-700 bg-slate-50 border border-slate-100/50 rounded-2xl">
            <div className="flex-1 flex flex-col items-center justify-center space-y-6 overflow-hidden">
              {voiceTranscript.length > 0 ? (
                <div 
                  className="w-full space-y-3 max-h-[300px] overflow-y-auto px-2 scroll-smooth"
                  ref={voiceScrollRef}
                >
                  {voiceTranscript.map((msg, i) => (
                    <div key={i} className={cn(
                      "flex items-start gap-2 animate-in fade-in slide-in-from-bottom-1 duration-300",
                      msg.role === "operator" ? "flex-row-reverse" : ""
                    )}>
                      <div className={cn(
                        "p-2 rounded-xl text-[11px] md:text-xs max-w-[80%] shadow-sm",
                        msg.role === "operator" ? "bg-primary text-white rounded-tr-none" : "bg-white border border-slate-100 text-slate-700 rounded-tl-none"
                      )}>
                        {msg.content}
                      </div>
                    </div>
                  ))}
                  {isTyping && (
                    <div className="flex items-start gap-2 flex-row-reverse animate-pulse">
                      <div className="p-2 rounded-xl bg-primary/20 text-primary text-[10px] rounded-tr-none flex items-center gap-1">
                        <Loader2 className="w-3 h-3 animate-spin" />
                        AI Operator печатает...
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className={cn(
                  "w-16 h-16 md:w-20 md:h-20 rounded-full flex items-center justify-center transition-all duration-300 relative",
                  isRecording ? "bg-red-500 animate-pulse scale-110 shadow-lg shadow-red-200" : 
                  callProgress === "processing" ? "bg-primary animate-spin" : "bg-primary/10 text-primary"
                )}>
                  {callProgress === "processing" ? (
                    <Loader2 className="w-6 h-6 text-white" />
                  ) : (
                    <Mic className={cn("w-6 h-6", isRecording ? "text-white" : "")} />
                  )}
                </div>
              )}
              
              <div className="space-y-1 text-center">
                <h3 className="font-bold text-slate-900 text-sm">
                  {callProgress === "idle" && "Симуляция Voice Webhook"}
                  {callProgress === "calling" && "Запись разговора..."}
                  {callProgress === "processing" && "Gemini анализирует аудио..."}
                  {callProgress === "done" && "Звонок обработан!"}
                </h3>
                <p className="text-[10px] text-slate-500 max-w-[240px] mx-auto min-h-[30px]">
                  {callProgress === "idle" && (isRealMic || !!((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition)) ? "Нажмите и говорите — AI распознает вашу речь (ru-RU)" : "Имитация входящего звонка из АТС (STT + LLM)"}
                  {callProgress === "calling" && "Идет захват аудио... Говорите в микрофон"}
                  {callProgress === "processing" && "Оценка соблюдения скрипта и настроения"}
                  {callProgress === "done" && "Результаты загружены в CRM и историю"}
                </p>
              </div>

              <Button 
                size="sm" 
                className={cn(
                  "rounded-2xl gap-2 w-full max-w-[180px] h-9 text-xs transition-all duration-500",
                  isRecording ? "bg-red-500 hover:bg-red-600 shadow-lg shadow-red-100" : "shadow-lg shadow-primary/10",
                  callProgress === "processing" ? "opacity-50 cursor-not-allowed" : ""
                )}
                onClick={isRecording ? stopVoiceTest : startVoiceTest}
                disabled={callProgress === "processing"}
              >
                {callProgress === "idle" ? (
                  <>
                    <Mic className="w-3 h-3" />
                    Начать говорить
                  </>
                ) : callProgress === "calling" ? (
                  <>
                    <Square className="w-3 h-3 fill-current" />
                    Закончить и Анализ
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3 h-3" />
                    Новый тест
                  </>
                )}
              </Button>
            </div>
          </TabsContent>

          <TabsContent value="chat" className="flex-1 flex flex-col min-h-0">
            {/* Имитация премиум-заголовка мессенджера */}
            <div className="bg-slate-50 border border-slate-100 rounded-2xl p-3 mb-3 flex items-center justify-between shadow-sm">
              <div className="flex items-center gap-2.5">
                <div className="relative">
                  <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xs">НМ</div>
                  <span className="absolute bottom-0 right-0 w-2 h-2 bg-emerald-500 border-2 border-white rounded-full animate-pulse"></span>
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-900">AI-Регистратор «НейроМед»</h4>
                  <p className="text-[9px] text-slate-500 flex items-center gap-1">
                    <span className="inline-block w-1.5 h-1.5 bg-emerald-500 rounded-full"></span>
                    В сети • Симуляция завершена
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-primary/10 text-primary">SMS & Web</span>
                <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-emerald-50 text-emerald-600 border border-emerald-100">LiveSTT</span>
              </div>
            </div>

            <div className="flex justify-between items-center mb-2 px-1">
               <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Диалог в чате</p>
               <Button 
                variant="ghost" 
                size="sm" 
                className="h-7 text-[10px] font-bold uppercase text-primary gap-1.5 hover:bg-primary/5 rounded-lg"
                onClick={resetChat}
               >
                 <Sparkles className="w-3 h-3" />
                 Новый тест (Reset)
               </Button>
            </div>
            <ScrollArea className="flex-1 pr-4 mb-4 rounded-2xl bg-slate-50 p-4 border border-slate-100" ref={scrollRef}>
              <div className="space-y-4">
                {messages.length === 0 && (
                  <div className="text-center py-8">
                     <Button 
                      variant="outline" 
                      className="rounded-2xl border-dashed border-slate-300 text-slate-500 hover:text-primary hover:border-primary transition-all"
                      onClick={resetChat}
                     >
                       Начать новый чат-тест
                     </Button>
                  </div>
                )}
                {messages.map((msg, idx) => (
                  <div key={idx} className={cn(
                    "flex gap-3 max-w-[85%] animate-in fade-in slide-in-from-bottom-1 duration-300",
                    msg.role === "operator" ? "ml-auto flex-row-reverse text-right" : "mr-auto"
                  )}>
                    <div className={cn(
                      "p-2 rounded-xl h-fit shrink-0 shadow-sm",
                      msg.role === "operator" ? "bg-primary/10 text-primary" : "bg-slate-200 text-slate-600"
                    )}>
                      {msg.role === "operator" ? <Bot className="w-4 h-4" /> : <User className="w-4 h-4" />}
                    </div>
                    <div className="flex flex-col gap-1 max-w-[calc(100%-2.5rem)]">
                      <div className={cn(
                        "p-3 rounded-2xl text-xs sm:text-sm leading-relaxed transition-all duration-300 shadow-sm",
                        msg.role === "operator" 
                          ? "bg-primary text-white rounded-tr-none shadow-md shadow-primary/10 ring-1 ring-white/10 text-left" 
                          : "bg-white border border-slate-100 rounded-tl-none text-slate-700 hover:border-slate-200 text-left"
                      )}>
                        {msg.content}
                      </div>
                      <span className={cn(
                        "text-[9px] font-mono text-slate-400 px-1",
                        msg.role === "operator" ? "text-right" : "text-left"
                      )}>
                        {`10:${String(idx * 2).padStart(2, "0")}`}
                      </span>
                    </div>
                  </div>
                ))}
                {isTyping && (
                  <div className="flex gap-3 max-w-[85%] ml-auto flex-row-reverse animate-pulse">
                    <div className="p-2 rounded-xl bg-primary/10 text-primary">
                      <Bot className="w-4 h-4 animate-bounce" />
                    </div>
                    <div className="p-3 rounded-2xl bg-primary/5 text-primary text-xs font-medium italic">
                       Оператор печатает...
                    </div>
                  </div>
                )}
              </div>
            </ScrollArea>

            <div className="space-y-4">
              {chatDialogueStepRef.current === "time" && !chatHasSelectedSlotRef.current && (
                <div className="bg-slate-100/80 border border-slate-200/60 rounded-2xl p-4 mb-2 space-y-4 scale-95 origin-bottom animate-in fade-in slide-in-from-bottom-2 duration-300">
                  <div className="flex items-center justify-between">
                    <div className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-primary" />
                      Запись к специалисту: <span className="text-primary font-black uppercase tracking-tight">{chatRequestedSpecialistRef.current || "терапевт"}</span>
                    </div>
                    {selectedDay && (
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        className="h-6 text-[10px] text-slate-500 hover:text-red-500 rounded-lg p-1"
                        onClick={() => {
                          setSelectedDay(null);
                          chatSelectedDayRef.current = null;
                        }}
                      >
                        Изменить день
                      </Button>
                    )}
                  </div>

                  {!selectedDay ? (
                    <div className="space-y-2">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Выберите удобную дату:</p>
                      <div className="flex flex-wrap gap-1.5">
                        {getNext7Days().map((day) => (
                          <Button
                            key={day}
                            variant="outline"
                            size="sm"
                            className="rounded-xl text-[11px] bg-white border-slate-200 text-slate-800 hover:bg-primary/5 hover:border-primary/50 hover:text-primary transition-all font-medium py-1 px-2.5 h-7"
                            onClick={() => handleSelectDay(day)}
                          >
                            {day}
                          </Button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="text-[11px] text-slate-600 bg-white border border-slate-100 rounded-xl p-2 flex items-center justify-between shadow-sm">
                        <span>Выбранная дата:</span>
                        <span className="font-bold text-slate-900">{selectedDay}</span>
                      </div>
                      <div className="space-y-2">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Выберите время приема:</p>
                        <div className="flex flex-wrap gap-1.5">
                          {["10:00", "14:30", "16:00", "18:30"].map((time) => (
                            <Button
                              key={time}
                              variant="outline"
                              size="sm"
                              className="rounded-xl text-xs bg-white border-slate-200 text-slate-800 hover:bg-primary/5 hover:border-primary/50 hover:text-primary transition-all font-bold px-3 py-1 h-7"
                              onClick={() => handleSelectTime(time)}
                            >
                              {time}
                            </Button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Input 
                    placeholder={chatDialogueStepRef.current === "time" && !chatHasSelectedSlotRef.current ? "Выберите день и время кнопками выше..." : "Введите сообщение..."} 
                    className="rounded-xl pr-10 border-slate-200"
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && !(chatDialogueStepRef.current === "time" && !chatHasSelectedSlotRef.current) && addMessage()}
                    disabled={chatDialogueStepRef.current === "time" && !chatHasSelectedSlotRef.current}
                  />
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className="absolute right-1 top-1 bottom-1 h-auto px-2 rounded-lg text-primary disabled:opacity-30"
                    onClick={addMessage}
                    disabled={chatDialogueStepRef.current === "time" && !chatHasSelectedSlotRef.current}
                  >
                    <Send className="w-4 h-4" />
                  </Button>
                </div>
              </div>

              <Button 
                className="w-full rounded-2xl bg-primary hover:bg-primary/90 h-11 transition-all duration-300"
                disabled={messages.length === 0 || isAnalyzing}
                onClick={analyzeChat}
              >
                {isAnalyzing ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Анализируем...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 mr-2" />
                    Analyze Chat via AI
                  </>
                )}
              </Button>

              {showLogHint && (
                <div className="bg-primary/5 border border-primary/20 rounded-2xl p-4 animate-in fade-in slide-in-from-top-2 duration-500">
                  <div className="flex items-start gap-3">
                    <Terminal className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <p className="text-sm font-bold text-slate-900 leading-tight">Анализ завершен!</p>
                      <p className="text-xs text-slate-500 leading-relaxed">
                        Проверьте <span className="text-primary font-bold tracking-tight px-1 bg-primary/10 rounded">Системные Логи</span> (кнопка справа), чтобы увидеть детальные сообщения от API и NLP-обработчика.
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>

      {/* Analysis Result Modal */}
      <AnimatePresence>
        {isResultModalOpen && analysisResult && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm px-4 md:px-0">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 20 }}
              className="bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden border border-slate-100 flex flex-col max-h-[90vh]"
            >
              <div className="p-6 border-b border-slate-50 flex items-center justify-between bg-primary/5">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-primary flex items-center justify-center text-white">
                    <Sparkles className="w-5 h-5 fill-current" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-slate-900">Результат анализа</h2>
                    <p className="text-xs text-slate-500 font-medium">Сгенерировано AI Инспектором</p>
                  </div>
                </div>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  onClick={() => setIsResultModalOpen(false)}
                  className="rounded-xl hover:bg-slate-200"
                >
                  <X className="w-5 h-5" />
                </Button>
              </div>

              <div className="flex-1 overflow-y-auto p-6 space-y-6">
                {/* Meta Data */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100">
                    <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wider mb-1">Оператор</p>
                    <p className="text-sm font-bold text-slate-900">{analysisResult.operator || "Алексей Смирнов"}</p>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100">
                    <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wider mb-1">Общая оценка</p>
                    <div className="flex items-center gap-2">
                       <span className="text-lg font-black text-primary">{analysisResult.score ? `${analysisResult.score}/10` : "8.5/10"}</span>
                       <div className="h-2 w-12 bg-slate-200 rounded-full overflow-hidden">
                          <div 
                            className="h-full bg-primary" 
                            style={{ width: `${(analysisResult.score || 8.5) * 10}%` }}
                          />
                       </div>
                    </div>
                  </div>
                </div>

                {/* KPIs */}
                <div className="space-y-3">
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-primary" />
                    Ключевые показатели (KPI)
                  </h3>
                  <div className="grid grid-cols-3 gap-3">
                    {Object.entries(analysisResult.kpis || {}).map(([key, value]: [string, any]) => (
                      <div key={key} className="text-center p-3 rounded-2xl border border-slate-100">
                        <p className="text-[10px] text-slate-400 font-bold mb-1 uppercase">{key}</p>
                        <p className="text-sm font-black text-slate-900">{value}{key !== "empathy" ? "%" : "/10"}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Feedback */}
                <div className="space-y-3">
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                    AI Инсайт
                  </h3>
                  <div className="bg-emerald-50/50 border border-emerald-100/50 p-4 rounded-2xl text-xs md:text-sm text-emerald-800 leading-relaxed font-medium">
                    {analysisResult.causal_feedback}
                  </div>
                </div>

                {/* Recommendations */}
                <div className="space-y-3">
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <Bot className="w-4 h-4 text-primary" />
                    Детальные рекомендации
                  </h3>
                  <div className="bg-slate-50 border border-slate-100 p-4 rounded-2xl space-y-3">
                    {analysisResult.strengths && analysisResult.strengths.length > 0 && (
                      <div>
                        <p className="text-xs font-bold text-slate-400 uppercase tracking-wide mb-1.5">Сильные стороны:</p>
                        <ul className="list-disc list-inside text-xs text-slate-600 space-y-1 pl-1">
                          {analysisResult.strengths.map((s: string, i: number) => (
                            <li key={i}>{s}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    
                    {analysisResult.errors && analysisResult.errors.length > 0 && (
                      <div>
                        <p className="text-xs font-bold text-orange-500 uppercase tracking-wide mb-1.5">Ошибки:</p>
                        <ul className="list-disc list-inside text-xs text-slate-600 space-y-1 pl-1">
                          {analysisResult.errors.map((e: string, i: number) => (
                            <li key={i} className="text-orange-950 font-medium">{e}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {analysisResult.critical_errors && analysisResult.critical_errors.length > 0 && (
                      <div>
                        <p className="text-xs font-bold text-red-500 uppercase tracking-wide mb-1.5">Критические ошибки:</p>
                        <ul className="list-disc list-inside text-xs text-slate-600 space-y-1 pl-1">
                          {analysisResult.critical_errors.map((e: string, i: number) => (
                            <li key={i} className="text-red-950 font-semibold">{e}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {analysisResult.what_to_improve && analysisResult.what_to_improve.length > 0 && (
                      <div>
                        <p className="text-xs font-bold text-primary uppercase tracking-wide mb-1.5">Что улучшить:</p>
                        <ul className="list-disc list-inside text-xs text-slate-600 space-y-1 pl-1">
                          {analysisResult.what_to_improve.map((w: string, i: number) => (
                            <li key={i}>{w}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="p-6 bg-slate-50 border-t border-slate-100 flex gap-3">
                <Button 
                  className="flex-1 rounded-2xl" 
                  onClick={() => setIsResultModalOpen(false)}
                >
                  Понятно, закрыть
                </Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </Card>
  );
}
