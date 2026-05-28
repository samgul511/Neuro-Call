import { useState } from "react";
import { LayoutDashboard, PhoneCall, MessageSquare, Users, Settings, Activity, LogOut, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

const navItems = [
  { id: "dashboard", icon: LayoutDashboard, label: "Дашборд" },
  { id: "calls", icon: PhoneCall, label: "Вызовы" },
  { id: "messages", icon: MessageSquare, label: "Сообщения" },
  { id: "agents", icon: Users, label: "Агенты" },
  { id: "settings", icon: Settings, label: "Настройки" },
];

interface SidebarProps {
  isMobile?: boolean;
  activeTab: string;
  onTabChange: (id: string) => void;
}

export function Sidebar({ isMobile, activeTab, onTabChange }: SidebarProps) {
  return (
    <div className={cn(
      "bg-white border-r border-slate-100 flex flex-col h-screen sticky top-0 shadow-[1px_0_10px_rgba(0,0,0,0.02)]",
      isMobile ? "w-full border-none" : "w-72"
    )}>
      <div className="p-8 flex items-center gap-4">
        <div className="bg-gradient-to-br from-primary to-primary-foreground p-3 rounded-2xl shadow-lg shadow-primary/20">
          <ShieldCheck className="w-6 h-6 text-white" />
        </div>
        <div>
          <h1 className="font-bold text-lg text-slate-900 leading-none tracking-tight">НейроМед</h1>
          <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-1">Клиника</p>
        </div>
      </div>
      
      <nav className="flex-1 px-4 space-y-1 mt-4">
        {navItems.map((item) => (
          <button
            key={item.id}
            onClick={() => onTabChange(item.id)}
            className={cn(
              "w-full flex items-center gap-4 px-4 py-3.5 rounded-2xl text-sm font-semibold transition-all duration-300",
              activeTab === item.id 
                ? "bg-slate-900 text-white shadow-xl shadow-slate-900/10" 
                : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"
            )}
          >
            <item.icon className={cn("w-5 h-5", activeTab === item.id ? "text-primary" : "text-slate-400")} />
            {item.label}
          </button>
        ))}
      </nav>

      <div className="p-4 space-y-4">
        <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100">
          <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">AI Контроль</p>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-success animate-pulse" />
            <span className="text-xs text-slate-700 font-bold uppercase tracking-tight">Защита активна</span>
          </div>
        </div>

        <div className="flex items-center gap-3 p-3 bg-white border border-slate-100 rounded-3xl shadow-sm">
          <Avatar className="w-10 h-10 border-2 border-primary/10">
            <AvatarImage src="https://api.dicebear.com/7.x/avataaars/svg?seed=Elena&gender=female" />
            <AvatarFallback>ЕЛ</AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-bold text-slate-900 truncate tracking-tight">Елена</p>
            <p className="text-xs font-medium text-slate-500 truncate uppercase mt-0.5">Администратор</p>
          </div>
          <button className="p-2 text-slate-400 hover:text-destructive transition-colors">
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
