import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { MoreHorizontal, ExternalLink } from "lucide-react";
import { cn } from "@/lib/utils";

const calls = [
  { id: "C-1024", operator: "Мария Иванова", patient: "FZ-152", duration: "4:32", fcr: true, score: 8.5, sentiment: "positive" },
  { id: "C-1025", operator: "Дмитрий Волков", patient: "AX-891", duration: "2:15", fcr: true, score: 9.2, sentiment: "positive" },
  { id: "C-1026", operator: "Светлана Кузнецова", patient: "KM-443", duration: "12:45", fcr: false, score: 4.8, sentiment: "negative" },
  { id: "C-1027", operator: "Роман Петров", patient: "PL-221", duration: "3:10", fcr: true, score: 7.5, sentiment: "neutral" },
  { id: "C-1028", operator: "Мария Иванова", patient: "TY-908", duration: "5:20", fcr: true, score: 8.1, sentiment: "positive" },
  { id: "C-1029", operator: "Дмитрий Волков", patient: "QX-112", duration: "1:45", fcr: false, score: 5.2, sentiment: "neutral" },
  { id: "C-1030", operator: "Елена Белова", patient: "ZZ-777", duration: "8:12", fcr: true, score: 6.8, sentiment: "neutral" },
];

export function CallsTable() {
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
                <TableHead className="font-bold text-slate-400 uppercase text-[10px] tracking-widest min-w-[100px]">ID звонка</TableHead>
                <TableHead className="font-bold text-slate-400 uppercase text-[10px] tracking-widest min-w-[150px]">Оператор</TableHead>
                <TableHead className="font-bold text-slate-400 uppercase text-[10px] tracking-widest min-w-[100px]">ID пациента</TableHead>
                <TableHead className="font-bold text-slate-400 uppercase text-[10px] tracking-widest min-w-[100px]">Длительность</TableHead>
                <TableHead className="font-bold text-slate-400 uppercase text-[10px] tracking-widest min-w-[80px]">FCR</TableHead>
                <TableHead className="font-bold text-slate-400 uppercase text-[10px] tracking-widest min-w-[150px]">Оценка AI</TableHead>
                <TableHead className="text-right"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {calls.map((call) => (
                <TableRow key={call.id} className="group hover:bg-slate-50/50 border-slate-50 transition-colors">
                  <TableCell className="font-bold text-slate-900">{call.id}</TableCell>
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
                    <span className={cn(
                      "font-medium",
                      parseInt(call.duration.split(":")[0]) >= 10 ? "text-yellow-600" : "text-slate-600"
                    )}>
                      {call.duration}
                    </span>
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
