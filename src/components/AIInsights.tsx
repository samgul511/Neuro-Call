import { useState, useEffect } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Sparkles, AlertCircle, Info, CheckCircle2 } from "lucide-react";

const insights = [
  {
    type: "alert",
    icon: AlertCircle,
    color: "text-destructive bg-destructive/10",
    message: "Агент Мария пропустила маркер доброжелательности в звонке #442",
    time: "12 мин. назад"
  },
  {
    type: "info",
    icon: Info,
    color: "text-primary bg-primary/10",
    message: "Обнаружено узкое место в IVR, вариант 2 (Биллинг)",
    time: "45 мин. назад"
  },
  {
    type: "success",
    icon: CheckCircle2,
    color: "text-success bg-success/10",
    message: "Соблюдение скрипта достигло 98% в утреннюю смену",
    time: "2 часа назад"
  }
];

export function AIInsights() {
  const [totalTests, setTotalTests] = useState<number>(0);

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const res = await fetch("/api/v1/history");
        if (res.ok) {
          const contentType = res.headers.get("content-type");
          if (contentType && contentType.includes("application/json")) {
            const data = await res.json();
            setTotalTests(data.length);
          }
        }
      } catch (e) {
        // Silently fail
      }
    };
    fetchHistory();
    const interval = setInterval(fetchHistory, 3000);
    return () => clearInterval(interval);
  }, []);

  return (
    <Card className="border-none shadow-sm rounded-3xl overflow-hidden h-full bg-white">
      <CardHeader className="p-4 md:p-6 lg:p-8 pb-4 flex flex-row items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-primary/10 rounded-xl">
            <Sparkles className="w-4 h-4 md:w-5 md:h-5 text-primary" />
          </div>
          <div>
            <CardTitle className="text-base md:text-lg font-bold text-slate-900 tracking-tight leading-tight">Коучинг AI-супервайзера</CardTitle>
            {totalTests > 0 && (
              <p className="text-[10px] text-primary font-bold uppercase tracking-tighter mt-0.5 animate-pulse">
                Проверено сегодня: {totalTests}
              </p>
            )}
          </div>
        </div>
        <button className="text-[10px] md:text-xs font-bold text-primary hover:underline whitespace-nowrap ml-1 shrink-0">Все</button>
      </CardHeader>
      <CardContent className="p-4 md:p-6 lg:p-8 pt-0 space-y-3">
        {insights.map((insight, index) => (
          <div key={index} className="flex gap-2.5 md:gap-4 p-3 md:p-4 rounded-2xl bg-slate-50 border border-slate-100/50 hover:border-primary/20 transition-all group overflow-hidden">
            <div className={`p-1.5 md:p-2 rounded-xl h-fit shrink-0 ${insight.color}`}>
              <insight.icon className="w-3.5 h-3.5 md:w-4 md:h-4" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs md:text-sm font-medium text-slate-800 leading-snug md:leading-relaxed break-words">{insight.message}</p>
              <p className="text-[10px] md:text-xs text-slate-400 mt-1 font-medium">{insight.time}</p>
            </div>
          </div>
        ))}
        
        <div className="mt-4 md:mt-6 p-4 rounded-2xl bg-primary/5 border border-primary/10">
          <p className="text-[10px] md:text-xs font-bold text-primary uppercase tracking-wider mb-2">Проактивный совет</p>
          <p className="text-xs md:text-sm text-slate-700 italic font-medium leading-relaxed">«Рекомендуется провести 5-минутный инструктаж для агента Марии по модулю „Доброжелательность прежде всего“».</p>
        </div>
      </CardContent>
    </Card>
  );
}
