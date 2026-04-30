import { ScrollText, Clock, Info, AlertTriangle, XCircle, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";

const logs = [
  {
    id: 1,
    time: "11:42:15",
    type: "info",
    message: "Вход в систему: Супервайзер Елена Соколова",
    icon: Info,
    color: "text-blue-500 bg-blue-50"
  },
  {
    id: 2,
    time: "11:40:02",
    type: "success",
    message: "Звонок #C-1024 завершен успешно (FCR)",
    icon: CheckCircle2,
    color: "text-green-500 bg-green-50"
  },
  {
    id: 3,
    time: "11:38:45",
    type: "warning",
    message: "Превышено время ожидания: Очередь 'Биллинг'",
    icon: AlertTriangle,
    color: "text-amber-500 bg-amber-50"
  },
  {
    id: 4,
    time: "11:35:12",
    type: "error",
    message: "Обрыв связи: Оператор Дмитрий Волков (Звонок #C-1029)",
    icon: XCircle,
    color: "text-red-500 bg-red-50"
  },
  {
    id: 5,
    time: "11:30:00",
    type: "info",
    message: "AI-анализ утренней смены завершен",
    icon: Info,
    color: "text-blue-500 bg-blue-50"
  },
  {
    id: 6,
    time: "11:25:44",
    type: "success",
    message: "Обновлены настройки IVR (Вариант 2)",
    icon: CheckCircle2,
    color: "text-green-500 bg-green-50"
  },
  {
    id: 7,
    time: "11:20:10",
    type: "warning",
    message: "Низкий уровень доброжелательности: Агент Мария Иванова",
    icon: AlertTriangle,
    color: "text-amber-500 bg-amber-50"
  },
  {
    id: 8,
    time: "11:15:05",
    type: "info",
    message: "Запуск системы мониторинга Neuro-Call",
    icon: Info,
    color: "text-blue-500 bg-blue-50"
  }
];

export function LogsPanel() {
  return (
    <div className="w-80 bg-white border-l border-slate-200 flex flex-col h-screen sticky top-0 overflow-hidden">
      <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-white/80 backdrop-blur-md sticky top-0 z-10">
        <div className="flex items-center gap-2">
          <ScrollText className="w-5 h-5 text-primary" />
          <h2 className="font-bold text-lg text-slate-900">Журнал логов</h2>
        </div>
        <span className="text-[10px] font-bold bg-slate-100 text-slate-500 px-2 py-1 rounded-full uppercase tracking-wider">Live</span>
      </div>
      
      <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-hide">
        {logs.map((log) => (
          <div key={log.id} className="relative pl-6 pb-4 border-l border-slate-100 last:border-0 last:pb-0">
            <div className={cn(
              "absolute -left-[11px] top-0 p-1 rounded-full border-2 border-white shadow-sm",
              log.color
            )}>
              <log.icon className="w-3 h-3" />
            </div>
            
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-slate-400 flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {log.time}
                </span>
              </div>
              <p className="text-xs font-medium text-slate-700 leading-relaxed">
                {log.message}
              </p>
            </div>
          </div>
        ))}
      </div>

      <div className="p-4 border-t border-slate-100 bg-slate-50/50">
        <button className="w-full py-2 text-xs font-bold text-slate-500 hover:text-primary hover:bg-white rounded-xl border border-transparent hover:border-slate-200 transition-all">
          Очистить журнал
        </button>
      </div>
    </div>
  );
}
