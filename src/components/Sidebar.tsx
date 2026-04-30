import { useState } from "react";
import { LayoutDashboard, PhoneCall, Users, Settings, Activity } from "lucide-react";
import { cn } from "@/lib/utils";

const navItems = [
  { id: "dashboard", icon: LayoutDashboard, label: "Дашборд" },
  { id: "calls", icon: PhoneCall, label: "Вызовы" },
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
      "bg-white border-r border-slate-200 flex flex-col h-screen sticky top-0",
      isMobile ? "w-full border-none" : "w-64"
    )}>
      <div className="p-6 flex items-center gap-4">
        <div className="bg-primary p-2 rounded-lg">
          <Activity className="w-6 h-6 text-white" />
        </div>
        <h1 className="font-bold text-xl text-slate-900 tracking-tight">Neuro-Call</h1>
      </div>
      
      <nav className="flex-1 px-4 space-y-1 mt-4">
        {navItems.map((item) => (
          <button
            key={item.id}
            onClick={() => onTabChange(item.id)}
            className={cn(
              "w-full flex items-center gap-4 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200",
              activeTab === item.id 
                ? "bg-primary/10 text-primary" 
                : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"
            )}
          >
            <item.icon className="w-5 h-5" />
            {item.label}
          </button>
        ))}
      </nav>

      <div className="p-4 border-t border-slate-100">
        <div className="bg-slate-50 rounded-2xl p-4">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Статус системы</p>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
            <span className="text-sm text-slate-700 font-medium">AI-супервайзер активен</span>
          </div>
        </div>
      </div>
    </div>
  );
}
