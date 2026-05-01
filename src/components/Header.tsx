import { Calendar as CalendarIcon, ChevronDown, Search, Bell, Menu, Terminal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { useState } from "react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Sidebar } from "./Sidebar";
import { SystemDebugger } from "./SystemDebugger";

interface HeaderProps {
  activeTab: string;
  onTabChange: (id: string) => void;
}

export function Header({ activeTab, onTabChange }: HeaderProps) {
  const [date, setDate] = useState<Date | undefined>(new Date());

  return (
    <header className="h-20 bg-white/80 backdrop-blur-md border-b border-slate-100 flex items-center justify-between px-4 md:px-8 sticky top-0 z-50">
      <div className="flex items-center gap-4 md:gap-8">
        {/* Mobile Sidebar Trigger */}
        <Sheet>
          <SheetTrigger render={<Button variant="ghost" size="icon" className="lg:hidden rounded-xl" />}>
            <Menu className="w-5 h-5 text-slate-600" />
          </SheetTrigger>
          <SheetContent side="left" className="p-0 w-64 border-none">
            <Sidebar isMobile activeTab={activeTab} onTabChange={onTabChange} />
          </SheetContent>
        </Sheet>

        <h2 className="text-lg md:text-2xl font-bold text-slate-900 tracking-tight truncate max-w-[150px] md:max-w-none">
          Система контроля «Вера»
        </h2>
        
        <div className="relative group hidden md:block">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-primary transition-colors" />
          <input 
            type="text" 
            placeholder="Поиск агентов, звонков..." 
            className="pl-10 pr-4 py-2 bg-slate-50 border-none rounded-xl text-sm w-48 lg:w-64 focus:ring-2 focus:ring-primary/20 transition-all outline-none"
          />
        </div>
      </div>

      <div className="flex items-center gap-2 md:gap-4">
        <div className="hidden sm:block">
          <Popover>
            <PopoverTrigger render={
              <Button
                variant="outline"
                className={cn(
                  "w-[140px] lg:w-[240px] justify-start text-left font-normal rounded-xl border-slate-200 hover:bg-slate-50 text-xs lg:text-sm",
                  !date && "text-muted-foreground"
                )}
              />
            }>
              <CalendarIcon className="mr-2 h-4 w-4 text-slate-500 hidden lg:block" />
              {date ? format(date, "PPP") : <span>Выберите дату</span>}
              <ChevronDown className="ml-auto h-4 w-4 text-slate-400" />
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0 rounded-2xl border-slate-200 shadow-xl" align="end">
              <Calendar
                mode="single"
                selected={date}
                onSelect={setDate}
                initialFocus
              />
            </PopoverContent>
          </Popover>
        </div>

        <Button variant="ghost" size="icon" className="rounded-xl relative">
          <Bell className="w-5 h-5 text-slate-600" />
          <span className="absolute top-2 right-2 w-2 h-2 bg-destructive rounded-full border-2 border-white" />
        </Button>

        {/* Mobile Debugger Trigger */}
        <Sheet>
          <SheetTrigger render={<Button variant="ghost" size="icon" className="xl:hidden rounded-xl" />}>
            <Terminal className="w-5 h-5 text-slate-600" />
          </SheetTrigger>
          <SheetContent side="right" className="p-0 w-[90vw] sm:w-[450px] border-none bg-slate-950">
            <SystemDebugger isMobile />
          </SheetContent>
        </Sheet>

        <div className="flex items-center gap-3 pl-2 md:pl-4 border-l border-slate-100">
          <div className="text-right hidden md:block">
            <p className="text-sm font-semibold text-slate-900">Д-р Елена Соколова</p>
            <p className="text-xs text-slate-500">Супервайзер</p>
          </div>
          <Avatar className="w-8 h-8 md:w-10 md:h-10 border-2 border-slate-100">
            <AvatarImage src="https://api.dicebear.com/7.x/avataaars/svg?seed=Elena" />
            <AvatarFallback>ЕС</AvatarFallback>
          </Avatar>
        </div>
      </div>
    </header>
  );
}
