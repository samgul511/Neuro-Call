import { useState } from "react";
import { Sidebar } from "./components/Sidebar";
import { Header } from "./components/Header";
import { KPICard } from "./components/KPICard";
import { Charts } from "./components/Charts";
import { AIInsights } from "./components/AIInsights";
import { CallsTable } from "./components/CallsTable";
import { SystemDebugger } from "./components/SystemDebugger";
import { AgentsList } from "./components/AgentsList";
import { SettingsPanel } from "./components/SettingsPanel";
import { CheckCircle2, Heart, FileText, PhoneOff } from "lucide-react";

export default function App() {
  const [activeTab, setActiveTab] = useState("dashboard");

  const renderContent = () => {
    switch (activeTab) {
      case "dashboard":
        return (
          <div className="space-y-6 md:space-y-8">
            {/* KPI Cards Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
              <KPICard 
                title="Средний FCR" 
                value="84.2%" 
                trend={12.5} 
                trendLabel="к прошл. месяцу" 
                icon={CheckCircle2}
              />
              <KPICard 
                title="Оценка доброжелательности" 
                value="8.4/10" 
                trend={4.2} 
                trendLabel="к прошл. неделе" 
                icon={Heart}
              />
              <KPICard 
                title="Соблюдение скрипта" 
                value="96.8%" 
                trend={-2.1} 
                trendLabel="ко вчера" 
                icon={FileText}
              />
              <KPICard 
                title="Уровень отказов (CAR)" 
                value="3.2%" 
                trend={1.5} 
                trendLabel="к прошл. месяцу" 
                icon={PhoneOff}
                isNegative
              />
            </div>

            {/* Charts and AI Insights Section */}
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 md:gap-8">
              <div className="xl:col-span-2 space-y-6 md:space-y-8">
                <Charts />
                <CallsTable />
              </div>
              <div className="xl:col-span-1">
                <div className="xl:sticky xl:top-28">
                  <AIInsights />
                </div>
              </div>
            </div>
          </div>
        );
      case "calls":
        return (
          <div className="space-y-6">
            <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Журнал вызовов</h2>
            <CallsTable />
          </div>
        );
      case "agents":
        return <AgentsList />;
      case "settings":
        return <SettingsPanel />;
      default:
        return null;
    }
  };

  return (
    <div className="flex min-h-screen bg-slate-50/50 font-sans selection:bg-primary/10 selection:text-primary overflow-hidden">
      {/* Desktop Sidebar */}
      <div className="hidden lg:block">
        <Sidebar activeTab={activeTab} onTabChange={setActiveTab} />
      </div>
      
      <main className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        <Header activeTab={activeTab} onTabChange={setActiveTab} />
        
        <div className="flex-1 p-4 md:p-8 space-y-6 md:space-y-8 max-w-[1600px] mx-auto w-full">
          {renderContent()}
        </div>
        
        <footer className="p-6 md:p-8 border-t border-slate-100 text-center">
          <p className="text-xs md:text-sm text-slate-400 font-medium">
            &copy; 2026 AI-супервайзер колл-центра Neuro-Call. Все права защищены.
          </p>
        </footer>
      </main>

      {/* Desktop Debugger */}
      <div className="hidden xl:block">
        <SystemDebugger />
      </div>
    </div>
  );
}
