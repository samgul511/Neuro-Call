import { useState, useEffect } from "react";
import { Sidebar } from "./components/Sidebar";
import { Header } from "./components/Header";
import { KPICard } from "./components/KPICard";
import { Charts } from "./components/Charts";
import { AIInsights } from "./components/AIInsights";
import { CallsTable } from "./components/CallsTable";
import { MessagesTable } from "./components/MessagesTable";
import { SystemDebugger } from "./components/SystemDebugger";
import { AgentsList } from "./components/AgentsList";
import { SettingsPanel } from "./components/SettingsPanel";
import { MainTestingWidget } from "./components/MainTestingWidget";
import { CheckCircle2, Heart, FileText, PhoneOff } from "lucide-react";

export default function App() {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [kpis, setKpis] = useState({
    fcr: "84.2%",
    empathy: "8.4/10",
    compliance: "96.8%",
    car: "3.2%"
  });

  const handleAnalysisSuccess = (data: any) => {
    // Assuming data contains updated metrics or we mock them based on analysis
    if (data.kpis) {
      setKpis({
        fcr: `${data.kpis.fcr}%`,
        empathy: `${data.kpis.empathy}/10`,
        compliance: `${data.kpis.compliance}%`,
        car: data.kpis.car ? `${data.kpis.car}%` : kpis.car
      });
    } else {
      // Small variation for visual feedback if no metrics returned
      setKpis(prev => ({
        ...prev,
        fcr: (parseFloat(prev.fcr) + 0.5).toFixed(1) + "%",
        compliance: (parseFloat(prev.compliance) + 0.2).toFixed(1) + "%",
      }));
    }
  };

  const renderContent = () => {
    switch (activeTab) {
      case "dashboard":
        return (
          <div className="space-y-6 md:space-y-8">
            {/* KPI Cards Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-4 2xl:grid-cols-4 gap-4 md:gap-6">
              <KPICard 
                title="Средний FCR" 
                value={kpis.fcr} 
                trend={12.5} 
                trendLabel="к прошл. месяцу" 
                icon={CheckCircle2}
              />
              <KPICard 
                title="Оценка доброжелательности" 
                value={kpis.empathy} 
                trend={4.2} 
                trendLabel="к прошл. неделе" 
                icon={Heart}
              />
              <KPICard 
                title="Соблюдение скрипта" 
                value={kpis.compliance} 
                trend={-2.1} 
                trendLabel="ко вчера" 
                icon={FileText}
              />
              <KPICard 
                title="Уровень отказов (CAR)" 
                value={kpis.car} 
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
              <div className="xl:col-span-1 space-y-6 md:space-y-8">
                <div className="xl:sticky xl:top-28 space-y-6 md:space-y-8">
                  <MainTestingWidget onAnalysisSuccess={handleAnalysisSuccess} />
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
      case "messages":
        return (
          <div className="space-y-6">
            <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Журнал сообщений (Чаты)</h2>
            <MessagesTable />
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

  useEffect(() => {
    // Health check diagnostic
    const checkHealth = async () => {
      try {
        const res = await fetch("/api/health");
        if (res.ok) {
          const contentType = res.headers.get("content-type");
          if (!contentType || !contentType.includes("application/json")) {
            throw new Error("Received non-JSON response for health check");
          }
          const data = await res.json();
          window.dispatchEvent(new CustomEvent("app-sys-log", {
            detail: {
              id: Date.now().toString(),
              date: new Date().toLocaleDateString("ru-RU"),
              timestamp: new Date().toLocaleTimeString("ru-RU"),
              type: "Network",
              message: "Initial health check successful",
              payload: data
            }
          }));
        } else {
          throw new Error(`Health check failed status: ${res.status}`);
        }
      } catch (err: any) {
        window.dispatchEvent(new CustomEvent("app-sys-log", {
          detail: {
            id: Date.now().toString(),
            date: new Date().toLocaleDateString("ru-RU"),
            timestamp: new Date().toLocaleTimeString("ru-RU"),
            type: "Error",
            message: `API Connectivity Error: ${err.message}`,
            payload: err
          }
        }));
      }
    };
    
    checkHealth();
  }, []);

  return (
    <div className="flex h-screen w-full bg-slate-50/50 font-sans selection:bg-primary/10 selection:text-primary overflow-hidden">
      {/* Desktop Sidebar */}
      <div className="hidden lg:block h-full">
        <Sidebar activeTab={activeTab} onTabChange={setActiveTab} />
      </div>
      
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        <Header activeTab={activeTab} onTabChange={setActiveTab} />
        
        <main className="flex-1 overflow-y-auto overflow-x-hidden">
          <div className="p-4 md:p-8 space-y-6 md:space-y-8 max-w-[1600px] mx-auto w-full">
            {renderContent()}
          </div>
        
        <footer className="p-6 md:p-8 border-t border-slate-100 text-center">
          <p className="text-xs md:text-sm text-slate-400 font-medium">
            &copy; 2026 Клиника «НейроМед»
          </p>
        </footer>
      </main>
    </div>

      {/* Desktop Debugger */}
      <div className="hidden xl:block h-full">
        <SystemDebugger />
      </div>
    </div>
  );
}
