import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Star, Phone, Clock, TrendingUp } from "lucide-react";

const agents = [
  { name: "Мария Иванова", status: "В звонке", calls: 24, rating: 4.9, time: "5ч 20м", efficiency: "+12%" },
  { name: "Дмитрий Волков", status: "Свободен", calls: 18, rating: 4.7, time: "4ч 45м", efficiency: "+5%" },
  { name: "Светлана Кузнецова", status: "Перерыв", calls: 15, rating: 4.2, time: "3ч 10м", efficiency: "-2%" },
  { name: "Роман Петров", status: "В звонке", calls: 21, rating: 4.8, time: "6ч 05м", efficiency: "+8%" },
  { name: "Елена Белова", status: "Свободен", calls: 12, rating: 4.5, time: "2ч 30м", efficiency: "+1%" },
];

export function AgentsList() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Эффективность агентов</h2>
        <Badge variant="outline" className="bg-white">Всего: {agents.length}</Badge>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {agents.map((agent) => (
          <Card key={agent.name} className="border-none shadow-sm rounded-3xl overflow-hidden hover:shadow-md transition-all group">
            <CardContent className="p-6">
              <div className="flex items-center gap-4 mb-6">
                <Avatar className="w-16 h-16 border-4 border-slate-50">
                  <AvatarImage src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${agent.name}`} />
                  <AvatarFallback>{agent.name[0]}</AvatarFallback>
                </Avatar>
                <div>
                  <h3 className="font-bold text-lg text-slate-900">{agent.name}</h3>
                  <Badge 
                    className={agent.status === "В звонке" ? "bg-primary/10 text-primary border-none" : agent.status === "Свободен" ? "bg-success/10 text-success border-none" : "bg-slate-100 text-slate-500 border-none"}
                  >
                    {agent.status}
                  </Badge>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="p-3 rounded-2xl bg-slate-50 space-y-1">
                  <div className="flex items-center gap-2 text-slate-400">
                    <Phone className="w-3 h-3" />
                    <span className="text-[10px] font-bold uppercase tracking-wider">Звонки</span>
                  </div>
                  <p className="text-lg font-bold text-slate-900">{agent.calls}</p>
                </div>
                <div className="p-3 rounded-2xl bg-slate-50 space-y-1">
                  <div className="flex items-center gap-2 text-slate-400">
                    <Star className="w-3 h-3 text-yellow-400" />
                    <span className="text-[10px] font-bold uppercase tracking-wider">Рейтинг</span>
                  </div>
                  <p className="text-lg font-bold text-slate-900">{agent.rating}</p>
                </div>
                <div className="p-3 rounded-2xl bg-slate-50 space-y-1">
                  <div className="flex items-center gap-2 text-slate-400">
                    <Clock className="w-3 h-3" />
                    <span className="text-[10px] font-bold uppercase tracking-wider">Время</span>
                  </div>
                  <p className="text-lg font-bold text-slate-900">{agent.time}</p>
                </div>
                <div className="p-3 rounded-2xl bg-slate-50 space-y-1">
                  <div className="flex items-center gap-2 text-slate-400">
                    <TrendingUp className="w-3 h-3 text-success" />
                    <span className="text-[10px] font-bold uppercase tracking-wider">Эфф-ть</span>
                  </div>
                  <p className="text-lg font-bold text-success">{agent.efficiency}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
