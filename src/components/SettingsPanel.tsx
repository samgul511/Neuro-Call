import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { BrainCircuit, ShieldCheck, Bell, Network, Settings } from "lucide-react";

export function SettingsPanel() {
  return (
    <div className="max-w-3xl mx-auto space-y-8">
      <div className="flex items-center gap-3">
        <div className="p-3 bg-primary/10 rounded-2xl">
          <Settings className="w-6 h-6 text-primary" />
        </div>
        <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Настройки AI-супервайзера</h2>
      </div>

      <div className="grid grid-cols-1 gap-6">
        <Card className="border-none shadow-sm rounded-3xl overflow-hidden">
          <CardHeader className="p-8 pb-4">
            <div className="flex items-center gap-3">
              <BrainCircuit className="w-5 h-5 text-primary" />
              <CardTitle className="text-lg font-bold text-slate-900">Аналитика и LLM</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="p-8 pt-0 space-y-6">
            <div className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 border border-slate-100">
              <div className="space-y-1">
                <Label className="text-sm font-bold text-slate-900">Автоматическая оценка FCR</Label>
                <p className="text-xs text-slate-500">AI будет автоматически определять, решен ли вопрос пациента.</p>
              </div>
              <Switch defaultChecked />
            </div>
            <div className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 border border-slate-100">
              <div className="space-y-1">
                <Label className="text-sm font-bold text-slate-900">Анализ эмоций в реальном времени</Label>
                <p className="text-xs text-slate-500">Определение тональности голоса и уровня стресса.</p>
              </div>
              <Switch defaultChecked />
            </div>
          </CardContent>
        </Card>

        <Card className="border-none shadow-sm rounded-3xl overflow-hidden">
          <CardHeader className="p-8 pb-4">
            <div className="flex items-center gap-3">
              <ShieldCheck className="w-5 h-5 text-success" />
              <CardTitle className="text-lg font-bold text-slate-900">Безопасность и Комплаенс</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="p-8 pt-0 space-y-6">
            <div className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 border border-slate-100">
              <div className="space-y-1">
                <Label className="text-sm font-bold text-slate-900">Маскирование ПДн (FZ-152)</Label>
                <p className="text-xs text-slate-500">Автоматическое скрытие ФИО и телефонов в логах.</p>
              </div>
              <Switch defaultChecked />
            </div>
            <div className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 border border-slate-100">
              <div className="space-y-1">
                <Label className="text-sm font-bold text-slate-900">Запись звонков</Label>
                <p className="text-xs text-slate-500">Хранение аудиозаписей для последующего анализа.</p>
              </div>
              <Switch defaultChecked />
            </div>
          </CardContent>
        </Card>

        <Card className="border-none shadow-sm rounded-3xl overflow-hidden">
          <CardHeader className="p-8 pb-4">
            <div className="flex items-center gap-3">
              <Bell className="w-5 h-5 text-yellow-500" />
              <CardTitle className="text-lg font-bold text-slate-900">Уведомления</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="p-8 pt-0 space-y-6">
            <div className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 border border-slate-100">
              <div className="space-y-1">
                <Label className="text-sm font-bold text-slate-900">Критические алерты</Label>
                <p className="text-xs text-slate-500">Уведомлять при CAR {">"} 5% или низком FCR.</p>
              </div>
              <Switch defaultChecked />
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
