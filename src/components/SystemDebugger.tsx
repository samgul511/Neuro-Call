import { useState, useEffect } from "react";
import { Terminal, Trash2, Filter, ChevronDown, Network, ShieldCheck, BrainCircuit, AlertCircle, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

type LogType = "Network" | "Security" | "LLM" | "Error";

interface LogEntry {
  id: string;
  timestamp: string;
  date: string;
  type: LogType;
  message: string;
  payload?: any;
}

const initialLogs: LogEntry[] = [
  {
    id: "1",
    date: "18.05.2026",
    timestamp: "11:42:15.234",
    type: "Network",
    message: "POST /api/v1/webhooks/telephony received",
    payload: { source: "Twilio", callId: "CA-88219", status: "ringing" }
  },
  {
    id: "2",
    date: "18.05.2026",
    timestamp: "11:42:15.890",
    type: "Security",
    message: "FZ-152 NER: Successfully masked patient name to [ФИО_СКРЫТО]",
    payload: { original: "Иван Иванов", masked: "[ФИО_СКРЫТО]", confidence: 0.99 }
  },
  {
    id: "3",
    date: "18.05.2026",
    timestamp: "11:42:16.450",
    type: "LLM",
    message: "Raw JSON evaluation process (FCR and Empathy scores)",
    payload: {
      scores: { fcr: 0.85, empathy: 0.92, compliance: 0.98 },
      reasoning: "Agent used appropriate greeting and addressed patient concerns promptly."
    }
  },
  {
    id: "4",
    date: "18.05.2026",
    timestamp: "11:42:17.112",
    type: "Error",
    message: "Validation error: Missing mandatory field 'patient_id' in payload",
    payload: { field: "patient_id", received: null, schema: "v2.1" }
  },
  {
    id: "5",
    date: "18.05.2026",
    timestamp: "11:42:18.005",
    type: "Network",
    message: "GET /api/v1/agents/status?id=maria_garcia",
    payload: { agent: "Maria Garcia", status: "on_call" }
  },
  {
    id: "6",
    date: "18.05.2026",
    timestamp: "11:42:19.443",
    type: "Security",
    message: "Access granted: Supervisor Elena Sokolova (UID: supervisor_01)",
  },
  {
    id: "7",
    date: "18.05.2026",
    timestamp: "11:42:20.120",
    type: "LLM",
    message: "Sentiment Analysis: Positive (0.88)",
    payload: { text: "Спасибо большое за помощь, доктор!", sentiment: "positive" }
  }
];

export function SystemDebugger({ isMobile }: { isMobile?: boolean }) {
  const [logs, setLogs] = useState<LogEntry[]>(initialLogs);
  const [filter, setFilter] = useState<LogType | "All">("All");
  const [isCollapsed, setIsCollapsed] = useState(true);
  const [hasUnreadLogs, setHasUnreadLogs] = useState(false);

  useEffect(() => {
    const handleNewLog = (event: any) => {
      const newLog = event.detail;
      setLogs(prev => [newLog, ...prev]);
      if (isCollapsed) {
        setHasUnreadLogs(true);
      }
    };
    window.addEventListener("app-sys-log", handleNewLog);
    return () => window.removeEventListener("app-sys-log", handleNewLog);
  }, [isCollapsed]);

  const toggleCollapse = () => {
    setIsCollapsed(!isCollapsed);
    if (isCollapsed) {
      setHasUnreadLogs(false);
    }
  };

  const filteredLogs = filter === "All" ? logs : logs.filter(l => l.type === filter);

  const getLogColor = (type: LogType) => {
    switch (type) {
      case "Network": return "text-blue-400";
      case "Security": return "text-green-400";
      case "LLM": return "text-yellow-400";
      case "Error": return "text-red-400";
      default: return "text-slate-300";
    }
  };

  const getLogIcon = (type: LogType) => {
    switch (type) {
      case "Network": return <Network className="w-3 h-3" />;
      case "Security": return <ShieldCheck className="w-3 h-3" />;
      case "LLM": return <BrainCircuit className="w-3 h-3" />;
      case "Error": return <AlertCircle className="w-3 h-3" />;
    }
  };

  if (isMobile) {
    return (
      <div className="bg-slate-950 flex flex-col h-full overflow-hidden font-mono">
        {/* Header */}
        <div className="p-4 bg-slate-900 border-b border-slate-800 flex items-center justify-between sticky top-0 z-10">
          <div className="flex items-center gap-2">
            <Terminal className="w-4 h-4 text-primary" />
            <h2 className="font-bold text-sm text-slate-100 uppercase tracking-widest">Live System Logs</h2>
          </div>
          
          <div className="flex items-center gap-2">
            <DropdownMenu>
              <DropdownMenuTrigger render={
                <Button variant="ghost" size="sm" className="h-8 text-[10px] text-slate-400 hover:text-slate-100 hover:bg-slate-800 gap-1 px-2" />
              }>
                <Filter className="w-3 h-3" />
                {filter}
                <ChevronDown className="w-3 h-3" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="bg-slate-900 border-slate-800 text-slate-300">
                <DropdownMenuItem onClick={() => setFilter("All")}>All</DropdownMenuItem>
                <DropdownMenuItem onClick={() => setFilter("Network")}>Network</DropdownMenuItem>
                <DropdownMenuItem onClick={() => setFilter("Security")}>Security</DropdownMenuItem>
                <DropdownMenuItem onClick={() => setFilter("LLM")}>LLM</DropdownMenuItem>
                <DropdownMenuItem onClick={() => setFilter("Error")}>Error</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <Button 
              variant="ghost" 
              size="sm" 
              className="h-8 w-8 text-slate-400 hover:text-red-400 hover:bg-red-400/10"
              onClick={() => setLogs([])}
            >
              <Trash2 className="w-3 h-3" />
            </Button>
          </div>
        </div>

        {/* Logs Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin scrollbar-thumb-slate-800 scrollbar-track-transparent">
          {filteredLogs.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-slate-600 space-y-2">
              <Terminal className="w-8 h-8 opacity-20" />
              <p className="text-xs italic">No logs found</p>
            </div>
          ) : (
            filteredLogs.map((log) => (
              <div key={log.id} className="space-y-1 group">
                <div className="flex items-start gap-2">
                  <div className="flex flex-col shrink-0 mt-0.5">
                    <span className="text-[9px] text-slate-400 font-bold leading-none mb-0.5">{log.date}</span>
                    <span className="text-[10px] text-slate-500 leading-none">[{log.timestamp}]</span>
                  </div>
                  <div className={cn("flex items-center gap-1 shrink-0 mt-0.5", getLogColor(log.type))}>
                    {getLogIcon(log.type)}
                    <span className="text-[10px] font-bold uppercase">{log.type}</span>
                  </div>
                  <p className={cn("text-xs md:text-sm font-medium leading-relaxed break-words", getLogColor(log.type))}>
                    {log.message}
                  </p>
                </div>
                
                {log.payload && (
                  <div className="ml-24 p-2 bg-slate-900/50 rounded border border-slate-800/50 group-hover:border-slate-700 transition-colors">
                    <pre className="text-[10px] text-slate-500 overflow-x-auto">
                      {JSON.stringify(log.payload, null, 2)}
                    </pre>
                  </div>
                )}
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="p-2 bg-slate-900 border-t border-slate-800 flex items-center justify-between text-[9px] text-slate-500">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1">
              <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
              ADLC: CONNECTED
            </span>
            <span>LATENCY: 42ms</span>
          </div>
          <span>V2.4.0-STABLE</span>
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex h-screen sticky top-0 z-[100]">
      {/* Toggle Button - Smaller and Russian text */}
      <button
        onClick={toggleCollapse}
        className={cn(
          "absolute top-1/2 -translate-y-1/2 w-8 h-24 bg-slate-900 border border-slate-700 rounded-l-xl flex items-center justify-center text-primary hover:text-white hover:bg-primary transition-all duration-500 shadow-2xl group z-[110]",
          isCollapsed ? "-left-8" : "-left-8"
        )}
        title={isCollapsed ? "Развернуть логи" : "Скрыть логи"}
      >
        {hasUnreadLogs && isCollapsed && (
          <div className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full animate-ping z-[120]" />
        )}
        {hasUnreadLogs && isCollapsed && (
          <div className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full z-[121]" />
        )}
        <div className="flex flex-col items-center gap-2">
          <div className={cn("transition-transform duration-500", isCollapsed ? "rotate-0" : "rotate-180")}>
            <ChevronLeft className="w-4 h-4" />
          </div>
          <span className="[writing-mode:vertical-lr] rotate-180 text-[8px] font-black tracking-[0.2em] uppercase opacity-50 group-hover:opacity-100 transition-opacity">
            {isCollapsed ? "ЛОГИ" : "СКРЫТЬ"}
          </span>
        </div>
      </button>

      {/* Collapsible Container */}
      <div className={cn(
        "bg-slate-950 border-l border-slate-800 flex flex-col h-full overflow-hidden font-mono shadow-2xl transition-all duration-500 ease-in-out",
        isCollapsed ? "w-0 border-none" : "w-[400px]"
      )}>
        {/* Header */}
        <div className="p-4 bg-slate-900 border-b border-slate-800 flex items-center justify-between sticky top-0 z-10 min-w-[400px]">
          <div className="flex items-center gap-2">
            <Terminal className="w-4 h-4 text-primary" />
            <h2 className="font-bold text-sm text-slate-100 uppercase tracking-widest">Live System Logs</h2>
          </div>
          
          <div className="flex items-center gap-2">
            <DropdownMenu>
              <DropdownMenuTrigger render={
                <Button variant="ghost" size="sm" className="h-8 text-[10px] text-slate-400 hover:text-slate-100 hover:bg-slate-800 gap-1 px-2" />
              }>
                <Filter className="w-3 h-3" />
                {filter}
                <ChevronDown className="w-3 h-3" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="bg-slate-900 border-slate-800 text-slate-300">
                <DropdownMenuItem onClick={() => setFilter("All")}>All</DropdownMenuItem>
                <DropdownMenuItem onClick={() => setFilter("Network")}>Network</DropdownMenuItem>
                <DropdownMenuItem onClick={() => setFilter("Security")}>Security</DropdownMenuItem>
                <DropdownMenuItem onClick={() => setFilter("LLM")}>LLM</DropdownMenuItem>
                <DropdownMenuItem onClick={() => setFilter("Error")}>Error</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <Button 
              variant="ghost" 
              size="sm" 
              className="h-8 w-8 text-slate-400 hover:text-red-400 hover:bg-red-400/10"
              onClick={() => setLogs([])}
            >
              <Trash2 className="w-3 h-3" />
            </Button>
          </div>
        </div>

        {/* Logs Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin scrollbar-thumb-slate-800 scrollbar-track-transparent min-w-[400px]">
          {filteredLogs.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-slate-600 space-y-2">
              <Terminal className="w-8 h-8 opacity-20" />
              <p className="text-xs italic">No logs found</p>
            </div>
          ) : (
            filteredLogs.map((log) => (
              <div key={log.id} className="space-y-1 group">
                <div className="flex items-start gap-2">
                  <div className="flex flex-col shrink-0 mt-0.5">
                    <span className="text-[9px] text-slate-400 font-bold leading-none mb-0.5">{log.date}</span>
                    <span className="text-[10px] text-slate-500 leading-none">[{log.timestamp}]</span>
                  </div>
                  <div className={cn("flex items-center gap-1 shrink-0 mt-0.5", getLogColor(log.type))}>
                    {getLogIcon(log.type)}
                    <span className="text-[10px] font-bold uppercase">{log.type}</span>
                  </div>
                  <p className={cn("text-xs md:text-sm font-medium leading-relaxed break-words", getLogColor(log.type))}>
                    {log.message}
                  </p>
                </div>
                
                {log.payload && (
                  <div className="ml-24 p-2 bg-slate-900/50 rounded border border-slate-800/50 group-hover:border-slate-700 transition-colors">
                    <pre className="text-[10px] text-slate-500 overflow-x-auto">
                      {JSON.stringify(log.payload, null, 2)}
                    </pre>
                  </div>
                )}
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="p-2 bg-slate-900 border-t border-slate-800 flex items-center justify-between text-[9px] text-slate-500 min-w-[400px]">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1">
              <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
              ADLC: CONNECTED
            </span>
            <span>LATENCY: 42ms</span>
          </div>
          <span>V2.4.0-STABLE</span>
        </div>
      </div>
    </div>
  );
}
