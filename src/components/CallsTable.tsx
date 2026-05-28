import { useState, useEffect } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { MoreHorizontal, ExternalLink, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

const initialCalls = [
  { id: "C-1024", operator: "Мария Иванова", patient: "FZ-152", duration: "4:32", fcr: true, score: 8.5, sentiment: "positive" },
  { id: "C-1025", operator: "Дмитрий Волков", patient: "AX-891", duration: "2:15", fcr: true, score: 9.2, sentiment: "positive" },
  { id: "C-1026", operator: "Светлана Кузнецова", patient: "KM-443", duration: "12:45", fcr: false, score: 4.8, sentiment: "negative" },
  { id: "C-1027", operator: "Роман Петров", patient: "PL-221", duration: "3:10", fcr: true, score: 7.5, sentiment: "neutral" },
];

export function CallsTable() {
  const [calls, setCalls] = useState([...initialCalls]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const fetchHistory = async (retryCount = 0) => {
      try {
        // Добавляем небольшую задержку перед первым запросом, чтобы дать серверу инициализироваться
        if (retryCount === 0 && !calls.some(c => (c as any).isNew)) {
          await new Promise(r => setTimeout(r, 500));
        }
        
        const res = await fetch("/api/v1/history");
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        
        const contentType = res.headers.get("content-type");
        if (!contentType || !contentType.includes("application/json")) {
          throw new Error("Received non-JSON response from server");
        }
        
        const data = await res.json();
        const realCalls = data.filter((item: any) => item.type === "call").map((item: any) => ({
            id: item.id,
            operator: item.operator || "AI System",
            patient: item.patient || "System",
            duration: item.duration || "0:00",
            fcr: item.kpis?.fcr > 80,
            score: item.score || 0,
            sentiment: item.sentiment || "neutral",
            time: item.time || new Date(item.timestamp).toLocaleTimeString("ru-RU", { hour: '2-digit', minute: '2-digit' }),
            date: item.date || new Date(item.timestamp).toLocaleDateString("ru-RU"),
            isNew: true
          }));
          
          setCalls([...realCalls, ...initialCalls]);
      } catch (e) {
        console.error("Failed to fetch history:", e);
        if (retryCount < 3) {
          setTimeout(() => fetchHistory(retryCount + 1), 1000 * (retryCount + 1));
        }
      }
    };

    fetchHistory();
    
    const historyHandler = () => fetchHistory(0);
    window.addEventListener("history-updated", historyHandler);
    const interval = setInterval(historyHandler, 5000);
    return () => {
      window.removeEventListener("history-updated", historyHandler);
      clearInterval(interval);
    };
  }, []);

  const getSentimentColor = (sentiment: string) => {
    switch (sentiment) {
      case "positive": return "text-success";
      case "negative": return "text-destructive";
      default: return "text-yellow-500";
    }
  };

  return (
    <Card className="border-none shadow-sm rounded-3xl overflow-hidden">
      <CardHeader className="p-8 pb-4 flex flex-row items-center justify-between">
        <CardTitle className="text-xl font-bold text-slate-900 tracking-tight">Последние звонки</CardTitle>
        <div className="flex gap-2">
          <Badge variant="outline" className="rounded-lg border-slate-200 text-slate-600 px-3 py-1">Экспорт CSV</Badge>
          <Badge variant="outline" className="rounded-lg border-slate-200 text-slate-600 px-3 py-1">Фильтр</Badge>
        </div>
      </CardHeader>
      <CardContent className="p-4 md:p-8 pt-0">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent border-slate-100">
                <TableHead className="font-bold text-slate-400 uppercase text-xs tracking-widest min-w-[100px]">ID / Дата</TableHead>
                <TableHead className="font-bold text-slate-400 uppercase text-xs tracking-widest min-w-[150px]">Оператор</TableHead>
                <TableHead className="font-bold text-slate-400 uppercase text-xs tracking-widest min-w-[100px]">ID пациента</TableHead>
                <TableHead className="font-bold text-slate-400 uppercase text-xs tracking-widest min-w-[100px]">Время</TableHead>
                <TableHead className="font-bold text-slate-400 uppercase text-xs tracking-widest min-w-[80px]">FCR</TableHead>
                <TableHead className="font-bold text-slate-400 uppercase text-xs tracking-widest min-w-[150px]">Оценка AI</TableHead>
                <TableHead className="text-right"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {calls.map((call, idx) => (
                <TableRow key={`${call.id}-${idx}`} className={cn(
                  "group hover:bg-slate-50/50 border-slate-50 transition-colors relative",
                  (call as any).isNew && "bg-primary/5 animate-in fade-in slide-in-from-left-2 duration-700"
                )}>
                  <TableCell className="font-bold text-slate-900">
                    <div className="flex flex-col">
                      <div className="flex items-center gap-2">
                        {call.id}
                        {(call as any).isNew && <div className="w-1.5 h-1.5 bg-primary rounded-full animate-pulse" />}
                      </div>
                      <span className="text-[10px] text-slate-400 font-medium">{(call as any).date || "19.05.2026"}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar className="w-8 h-8">
                        <AvatarImage src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${call.operator}`} />
                        <AvatarFallback>{call.operator[0]}</AvatarFallback>
                      </Avatar>
                      <span className="font-semibold text-slate-700 whitespace-nowrap">{call.operator}</span>
                    </div>
                  </TableCell>
                  <TableCell className="font-mono text-xs text-slate-500 font-medium">{call.patient}</TableCell>
                  <TableCell>
                    <div className="flex flex-col">
                      <span className={cn(
                        "font-bold",
                        (call as any).duration && parseInt(call.duration.split(":")[0]) >= 10 ? "text-yellow-600" : "text-primary"
                      )}>
                        {(call as any).time || call.duration}
                      </span>
                      <span className="text-[10px] text-slate-400 font-medium">Длит: {call.duration}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge 
                      className={call.fcr ? "bg-success/10 text-success border-none" : "bg-destructive/10 text-destructive border-none"}
                    >
                      {call.fcr ? "Да" : "Нет"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <div className="w-20 md:w-24 h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div 
                          className={`h-full rounded-full ${call.score >= 8 ? "bg-success" : call.score >= 6 ? "bg-primary" : "bg-destructive"}`}
                          style={{ width: `${call.score * 10}%` }}
                        />
                      </div>
                      <span className={cn("text-sm font-bold", getSentimentColor(call.sentiment))}>
                        {call.score}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    <button className="p-2 hover:bg-slate-100 rounded-xl transition-colors text-slate-400 hover:text-primary">
                      <ExternalLink className="w-4 h-4" />
                    </button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
