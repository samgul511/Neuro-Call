import { Card, CardContent } from "@/components/ui/card";
import { TrendingUp, TrendingDown, LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface KPICardProps {
  title: string;
  value: string | number;
  trend: number;
  trendLabel: string;
  icon: LucideIcon;
  isNegative?: boolean;
}

export function KPICard({ title, value, trend, trendLabel, icon: Icon, isNegative }: KPICardProps) {
  const isPositiveTrend = trend > 0;
  // For CAR (Call Abandon Rate), a positive trend (increase) is negative for the business
  const isAlert = isNegative ? isPositiveTrend : !isPositiveTrend;

  return (
    <Card className="border-none shadow-[0_2px_15px_-3px_rgba(0,0,0,0.07),0_10px_20px_-2px_rgba(0,0,0,0.04)] hover:shadow-[0_10px_25px_-5px_rgba(0,0,0,0.1),0_20px_25px_-5px_rgba(0,0,0,0.04)] transition-all duration-500 rounded-[2.5rem] overflow-hidden group bg-white/80 backdrop-blur-sm">
      <CardContent className="p-7">
        <div className="flex justify-between items-start mb-6">
          <div className="p-4 rounded-2xl bg-slate-50 group-hover:bg-primary/10 transition-all duration-500 group-hover:scale-110">
            <Icon className="w-6 h-6 text-primary" />
          </div>
          <div className={cn(
            "flex items-center gap-1 px-2 py-1 rounded-full text-xs font-bold",
            isAlert ? "bg-destructive/10 text-destructive" : "bg-success/10 text-success"
          )}>
            {isPositiveTrend ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
            {Math.abs(trend)}%
          </div>
        </div>
        
        <div className="mt-2">
          <p className="text-xs sm:text-sm font-medium text-slate-500 mb-1 leading-tight">{title}</p>
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <h3 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">{value}</h3>
            <span className="text-[10px] sm:text-xs text-slate-400 font-medium whitespace-nowrap">{trendLabel}</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
