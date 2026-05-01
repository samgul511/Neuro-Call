import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { MessageSquare, ExternalLink } from "lucide-react";
import { cn } from "@/lib/utils";

const messages = [
  { id: "M-5001", operator: "Мария Иванова", patient: "FZ-152", channel: "WhatsApp", time: "10:15", status: "replied", score: 9.5, sentiment: "positive" },
  { id: "M-5002", operator: "Дмитрий Волков", patient: "AX-891", channel: "Telegram", time: "10:32", status: "pending", score: 0, sentiment: "neutral" },
  { id: "M-5003", operator: "Светлана Кузнецова", patient: "KM-443", channel: "Сайт", time: "11:05", status: "replied", score: 4.2, sentiment: "negative" },
  { id: "M-5004", operator: "Роман Петров", patient: "PL-221", channel: "WhatsApp", time: "11:20", status: "replied", score: 8.8, sentiment: "positive" },
  { id: "M-5005", operator: "Мария Иванова", patient: "TY-908", channel: "Telegram", time: "11:45", status: "replied", score: 9.1, sentiment: "positive" },
  { id: "M-5006", operator: "Елена Белова", patient: "ZZ-777", channel: "WhatsApp", time: "12:10", status: "replied", score: 7.9, sentiment: "neutral" },
];

export function MessagesTable() {
  const getSentimentColor = (sentiment: string) => {
    switch (sentiment) {
      case "positive": return "text-success";
      case "negative": return "text-destructive";
      default: return "text-yellow-500";
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "replied": 
        return <Badge className="bg-success/10 text-success border-none">Отвечено</Badge>;
      case "pending": 
        return <Badge className="bg-yellow-100 text-yellow-700 border-none">Ожидает</Badge>;
      default: 
        return <Badge className="bg-slate-100 text-slate-500 border-none">Архив</Badge>;
    }
  };

  return (
    <Card className="border-none shadow-sm rounded-3xl overflow-hidden">
      <CardHeader className="p-8 pb-4 flex flex-row items-center justify-between">
        <CardTitle className="text-xl font-bold text-slate-900 tracking-tight">Журнал сообщений (Чаты)</CardTitle>
        <div className="flex gap-2">
          <Badge variant="outline" className="rounded-lg border-slate-200 text-slate-600 px-3 py-1">Экспорт</Badge>
          <Badge variant="outline" className="rounded-lg border-slate-200 text-slate-600 px-3 py-1">Каналы</Badge>
        </div>
      </CardHeader>
      <CardContent className="p-4 md:p-8 pt-0">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent border-slate-100">
                <TableHead className="font-bold text-slate-400 uppercase text-[10px] tracking-widest min-w-[100px]">ID диалога</TableHead>
                <TableHead className="font-bold text-slate-400 uppercase text-[10px] tracking-widest min-w-[150px]">Оператор</TableHead>
                <TableHead className="font-bold text-slate-400 uppercase text-[10px] tracking-widest min-w-[100px]">Канал</TableHead>
                <TableHead className="font-bold text-slate-400 uppercase text-[10px] tracking-widest min-w-[100px]">Время</TableHead>
                <TableHead className="font-bold text-slate-400 uppercase text-[10px] tracking-widest min-w-[100px]">Статус</TableHead>
                <TableHead className="font-bold text-slate-400 uppercase text-[10px] tracking-widest min-w-[150px]">AI-скоринг</TableHead>
                <TableHead className="text-right"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {messages.map((msg) => (
                <TableRow key={msg.id} className="group hover:bg-slate-50/50 border-slate-50 transition-colors">
                  <TableCell className="font-bold text-slate-900">{msg.id}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar className="w-8 h-8">
                        <AvatarImage src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${msg.operator}`} />
                        <AvatarFallback>{msg.operator[0]}</AvatarFallback>
                      </Avatar>
                      <span className="font-semibold text-slate-700 whitespace-nowrap">{msg.operator}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="text-[10px] border-slate-100">{msg.channel}</Badge>
                    </div>
                  </TableCell>
                  <TableCell className="text-slate-500 font-medium">{msg.time}</TableCell>
                  <TableCell>{getStatusBadge(msg.status)}</TableCell>
                  <TableCell>
                    {msg.status === "pending" ? (
                      <span className="text-xs text-slate-400 italic">В процессе...</span>
                    ) : (
                      <div className="flex items-center gap-2">
                        <div className="w-20 md:w-24 h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div 
                            className={`h-full rounded-full ${msg.score >= 8 ? "bg-success" : msg.score >= 6 ? "bg-primary" : "bg-destructive"}`}
                            style={{ width: `${msg.score * 10}%` }}
                          />
                        </div>
                        <span className={cn("text-sm font-bold", getSentimentColor(msg.sentiment))}>
                          {msg.score}
                        </span>
                      </div>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    <button className="p-2 hover:bg-slate-100 rounded-xl transition-colors text-slate-400 hover:text-primary">
                      <MessageSquare className="w-4 h-4" />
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
