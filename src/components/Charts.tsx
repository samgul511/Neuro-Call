import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from "recharts";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";

const lineData = [
  { name: "Пн", volume: 450, abandoned: 24 },
  { name: "Вт", volume: 520, abandoned: 18 },
  { name: "Ср", volume: 480, abandoned: 32 },
  { name: "Чт", volume: 610, abandoned: 45 },
  { name: "Пт", volume: 590, abandoned: 28 },
  { name: "Сб", volume: 320, abandoned: 12 },
  { name: "Вс", volume: 280, abandoned: 8 },
];

const pieData = [
  { name: "Отлично (9-10)", value: 45, color: "#10B981" },
  { name: "Хорошо (7-8)", value: 30, color: "#1E40AF" },
  { name: "Средне (5-6)", value: 15, color: "#F59E0B" },
  { name: "Требует проверки (<5)", value: 10, color: "#EF4444" },
];

export function Charts() {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <div className="h-6 w-1 bg-primary rounded-full" />
        <h3 className="text-sm font-bold text-slate-500 uppercase tracking-widest">Аналитические тренды</h3>
      </div>
      <div className="grid grid-cols-1 2xl:grid-cols-3 gap-6 md:gap-8">
        {/* Line Chart (2/3 width) */}
        <Card className="2xl:col-span-2 border-none shadow-[0_10px_25px_-5px_rgba(0,0,0,0.05),0_8px_10px_-6px_rgba(0,0,0,0.05)] rounded-3xl overflow-hidden bg-white">
        <CardHeader className="p-8 pb-0">
          <CardTitle className="text-lg font-bold text-slate-900 tracking-tight">Объем звонков и пропущенные вызовы</CardTitle>
          <p className="text-sm text-slate-500">Тренды производительности за последние 7 дней</p>
        </CardHeader>
        <CardContent className="p-8 h-[400px]">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={lineData}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis 
                dataKey="name" 
                axisLine={false} 
                tickLine={false} 
                tick={{ fill: "#94a3b8", fontSize: 12 }}
                dy={10}
              />
              <YAxis 
                axisLine={false} 
                tickLine={false} 
                tick={{ fill: "#94a3b8", fontSize: 12 }}
              />
              <Tooltip 
                contentStyle={{ 
                  borderRadius: "16px", 
                  border: "none", 
                  boxShadow: "0 10px 15px -3px rgb(0 0 0 / 0.1)",
                  padding: "12px"
                }}
              />
              <Legend verticalAlign="top" align="right" iconType="circle" height={36} />
              <Line 
                type="monotone" 
                dataKey="volume" 
                stroke="#1E40AF" 
                strokeWidth={3} 
                dot={{ r: 4, fill: "#1E40AF", strokeWidth: 2, stroke: "#fff" }}
                activeDot={{ r: 6, strokeWidth: 0 }}
                name="Общий объем"
              />
              <Line 
                type="monotone" 
                dataKey="abandoned" 
                stroke="#EF4444" 
                strokeWidth={3} 
                dot={{ r: 4, fill: "#EF4444", strokeWidth: 2, stroke: "#fff" }}
                activeDot={{ r: 6, strokeWidth: 0 }}
                name="Пропущенные"
              />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Donut Chart (1/3 width) */}
      <Card className="border-none shadow-[0_10px_25px_-5px_rgba(0,0,0,0.05),0_8px_10px_-6px_rgba(0,0,0,0.05)] rounded-3xl overflow-hidden bg-white">
        <CardHeader className="p-8 pb-0">
          <CardTitle className="text-lg font-bold text-slate-900 tracking-tight">Распределение оценок операторов</CardTitle>
          <p className="text-sm text-slate-500">На основе оценки AI</p>
        </CardHeader>
        <CardContent className="p-8 h-[400px] flex flex-col items-center justify-center">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={pieData}
                cx="50%"
                cy="50%"
                innerRadius={70}
                outerRadius={100}
                paddingAngle={8}
                dataKey="value"
              >
                {pieData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip 
                contentStyle={{ 
                  borderRadius: "16px", 
                  border: "none", 
                  boxShadow: "0 10px 15px -3px rgb(0 0 0 / 0.1)",
                  padding: "12px"
                }}
              />
              <Legend verticalAlign="bottom" align="center" iconType="circle" />
            </PieChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
      </div>
    </div>
  );
}
