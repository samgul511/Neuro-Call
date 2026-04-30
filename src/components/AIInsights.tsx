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
  return (
    <Card className="border-none shadow-sm rounded-3xl overflow-hidden h-full">
      <CardHeader className="p-8 pb-4 flex flex-row items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-primary/10 rounded-xl">
            <Sparkles className="w-5 h-5 text-primary" />
          </div>
          <CardTitle className="text-lg font-bold text-slate-900 tracking-tight">Коучинг AI-супервайзера</CardTitle>
        </div>
        <button className="text-xs font-bold text-primary hover:underline">Смотреть все</button>
      </CardHeader>
      <CardContent className="p-8 pt-0 space-y-4">
        {insights.map((insight, index) => (
          <div key={index} className="flex gap-4 p-4 rounded-2xl bg-slate-50 border border-slate-100/50 hover:border-primary/20 transition-all group">
            <div className={`p-2 rounded-xl h-fit ${insight.color}`}>
              <insight.icon className="w-4 h-4" />
            </div>
            <div className="flex-1">
              <p className="text-sm font-medium text-slate-800 leading-relaxed">{insight.message}</p>
              <p className="text-xs text-slate-400 mt-1 font-medium">{insight.time}</p>
            </div>
          </div>
        ))}
        
        <div className="mt-6 p-4 rounded-2xl bg-primary/5 border border-primary/10">
          <p className="text-xs font-bold text-primary uppercase tracking-wider mb-2">Проактивный совет</p>
          <p className="text-sm text-slate-700 italic font-medium">«Рекомендуется провести 5-минутный инструктаж для агента Марии по модулю „Доброжелательность прежде всего“».</p>
        </div>
      </CardContent>
    </Card>
  );
}
