"use client";

import { useState, useEffect, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line, Legend,
} from "recharts";
import { Download, TrendingUp, TrendingDown, Loader2 } from "lucide-react";

const CHART_COLORS = ["#D45D3D", "#4A8C7C", "#C4A35A", "#8B6F9E", "#D48C5D", "#5A9C8C", "#A0C4E8", "#F0A0A0"];

interface AnalyticsData {
  kpi: {
    revenue: number; revenueChange: number;
    bookingsCount: number; bookingsChange: number;
    avgCheck: number; cancellationsPercent: number; noShowPercent: number;
    retention: number; totalClients: number; activeStaff: number;
  };
  revenue: { byDay: Record<string, number>; byStaff: Record<string, number>; byService: Record<string, number>; total: number };
  staff: Array<{
    id: string; name: string; colorTag: string;
    totalBookings: number; completed: number; revenue: number;
    noShows: number; avgCheck: number; avgRating: number; utilization: number;
  }>;
  clients: { total: number; newClients: number; returningClients: number; churnedClients: number; ltv: number; sourceCounts: Record<string, number> };
  services: Array<{ id: string; name: string; total: number; completed: number; revenue: number; avgPrice: number; conversion: number }>;
}

const PERIODS = [
  { label: "Сегодня", days: 0 },
  { label: "Неделя", days: 7 },
  { label: "Месяц", days: 30 },
  { label: "Квартал", days: 90 },
];

export default function AnalyticsPage() {
  const [tab, setTab] = useState("overview");
  const [periodDays, setPeriodDays] = useState(30);
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    const res = await fetch(`/api/analytics?days=${periodDays}`);
    const result = await res.json();
    setData(result);
    setLoading(false);
  }, [periodDays]);

  useEffect(() => { loadData(); }, [loadData]);

  if (!data) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const kpi = data.kpi;

  const revenueChartData = Object.entries(data.revenue.byDay).map(([day, amount]) => ({
    date: new Date(day).toLocaleDateString("ru", { day: "numeric", month: "short" }),
    revenue: Math.round(amount / 100),
  }));

  const serviceRevenue = data.services.slice(0, 10).map((s) => ({
    name: s.name,
    revenue: Math.round(s.revenue / 100),
    bookings: s.total,
  }));

  const sourceData = Object.entries(data.clients.sourceCounts).map(([name, count]) => ({
    name: { ONLINE_LINK: "Ссылка", WIDGET: "Виджет", MAP: "Карты", CATALOG: "Каталог", MANUAL: "Вручную" }[name] ?? name,
    value: count,
  }));

  const staffChartData = data.staff.map((s) => ({
    name: s.name.split(" ")[0],
    revenue: Math.round(s.revenue / 100),
    utilization: s.utilization,
    avgCheck: Math.round(s.avgCheck / 100),
  }));

  const csvExport = () => {
    const headers = ["Показатель", "Значение"];
    const rows = [
      ["Выручка", `${(kpi.revenue / 100).toLocaleString("ru")} ₽`],
      ["Записей", String(kpi.bookingsCount)],
      ["Средний чек", `${(kpi.avgCheck / 100).toLocaleString("ru")} ₽`],
      ["Отмены", `${kpi.cancellationsPercent}%`],
      ["Неявки", `${kpi.noShowPercent}%`],
      ["Удержание", `${kpi.retention}%`],
      ["Клиентов", String(kpi.totalClients)],
    ];
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "analytics.csv"; a.click();
  };

  const tabs = ["overview", "revenue", "staff", "clients", "services"];
  const tabLabels: Record<string, string> = {
    overview: "Обзор", revenue: "Выручка", staff: "Мастера", clients: "Клиенты", services: "Услуги",
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div className="flex gap-1">
          {tabs.map((t) => (
            <Button key={t} variant={tab === t ? "default" : "ghost"} size="sm" onClick={() => setTab(t)}>
              {tabLabels[t]}
            </Button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <Select value={String(periodDays)} onValueChange={(v) => setPeriodDays(Number(v))}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PERIODS.map((p) => (
                <SelectItem key={p.days} value={String(p.days)}>{p.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button variant="outline" size="sm" onClick={csvExport}>
            <Download className="h-4 w-4 mr-1" /> CSV
          </Button>
        </div>
      </div>

      {tab === "overview" && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <KpiCard title="Выручка" value={`${(kpi.revenue / 100).toLocaleString("ru")} ₽`} change={kpi.revenueChange} />
            <KpiCard title="Записей" value={String(kpi.bookingsCount)} change={kpi.bookingsChange} />
            <KpiCard title="Средний чек" value={`${(kpi.avgCheck / 100).toLocaleString("ru")} ₽`} />
            <KpiCard title="Отмен" value={`${kpi.cancellationsPercent}%`} negative />
            <KpiCard title="Неявок" value={`${kpi.noShowPercent}%`} negative />
            <KpiCard title="Удержание" value={`${kpi.retention}%`} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <KpiCard title="Активных клиентов" value={String(kpi.totalClients)} />
            <KpiCard title="Мастеров" value={String(kpi.activeStaff)} />
          </div>
        </div>
      )}

      {tab === "revenue" && (
        <div className="space-y-6">
          <Card className="border-border/50">
            <CardHeader><CardTitle className="text-base">Выручка по дням</CardTitle></CardHeader>
            <CardContent>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={revenueChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                    <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} tickFormatter={(v) => `${v}₽`} />
                    <Tooltip formatter={(v: number) => [`${v.toLocaleString("ru")} ₽`, "Выручка"]} />
                    <Bar dataKey="revenue" fill="var(--color-brand-500)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="border-border/50">
              <CardHeader><CardTitle className="text-base">По услугам (топ-10)</CardTitle></CardHeader>
              <CardContent>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={serviceRevenue} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                      <XAxis type="number" tick={{ fontSize: 12 }} />
                      <YAxis dataKey="name" type="category" width={120} tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="revenue" fill="var(--color-brand-500)" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
            <Card className="border-border/50">
              <CardHeader><CardTitle className="text-base">По мастерам</CardTitle></CardHeader>
              <CardContent>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={staffChartData} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                      <XAxis type="number" tick={{ fontSize: 12 }} />
                      <YAxis dataKey="name" type="category" width={80} tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="revenue" fill="var(--color-chart-2)" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {tab === "staff" && (
        <Card className="border-border/50">
          <CardContent className="p-0">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground">Мастер</th>
                  <th className="text-right px-4 py-3 font-medium text-muted-foreground">Загрузка</th>
                  <th className="text-right px-4 py-3 font-medium text-muted-foreground">Выручка</th>
                  <th className="text-right px-4 py-3 font-medium text-muted-foreground">Сред. чек</th>
                  <th className="text-right px-4 py-3 font-medium text-muted-foreground">Рейтинг</th>
                  <th className="text-right px-4 py-3 font-medium text-muted-foreground">Неявки</th>
                </tr>
              </thead>
              <tbody>
                {data.staff.map((s) => (
                  <tr key={s.id} className="border-b border-border last:border-0">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: s.colorTag }} />
                        <span>{s.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <div className="h-2 w-24 rounded-full bg-muted overflow-hidden">
                          <div className="h-full rounded-full bg-brand-500" style={{ width: `${s.utilization}%` }} />
                        </div>
                        <span className="text-xs text-muted-foreground">{s.utilization}%</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right font-medium">{(s.revenue / 100).toLocaleString("ru")} ₽</td>
                    <td className="px-4 py-3 text-right">{(s.avgCheck / 100).toLocaleString("ru")} ₽</td>
                    <td className="px-4 py-3 text-right">{s.avgRating > 0 ? `★ ${s.avgRating}` : "—"}</td>
                    <td className="px-4 py-3 text-right">{s.noShows}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      {tab === "clients" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="border-border/50">
            <CardHeader><CardTitle className="text-base">Клиентская база</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between py-2 border-b border-border">
                <span className="text-sm">Всего клиентов</span>
                <span className="text-sm font-semibold">{data.clients.total}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-border">
                <span className="text-sm">Новые</span>
                <span className="text-sm font-semibold text-green-600">{data.clients.newClients}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-border">
                <span className="text-sm">Постоянные (повторные)</span>
                <span className="text-sm font-semibold text-brand-600">{data.clients.returningClients}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-border">
                <span className="text-sm">Отток (не были &gt;90 дн)</span>
                <span className="text-sm font-semibold text-destructive">{data.clients.churnedClients}</span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-sm">LTV (средний)</span>
                <span className="text-sm font-semibold">{(data.clients.ltv / 100).toLocaleString("ru")} ₽</span>
              </div>
            </CardContent>
          </Card>
          <Card className="border-border/50">
            <CardHeader><CardTitle className="text-base">Источники записей</CardTitle></CardHeader>
            <CardContent>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={sourceData}
                      cx="50%" cy="50%" innerRadius={50} outerRadius={80}
                      dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    >
                      {sourceData.map((_, i) => (
                        <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {tab === "services" && (
        <Card className="border-border/50">
          <CardContent className="p-0">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground">Услуга</th>
                  <th className="text-right px-4 py-3 font-medium text-muted-foreground">Записей</th>
                  <th className="text-right px-4 py-3 font-medium text-muted-foreground">Выполнено</th>
                  <th className="text-right px-4 py-3 font-medium text-muted-foreground">Выручка</th>
                  <th className="text-right px-4 py-3 font-medium text-muted-foreground">Конверсия</th>
                </tr>
              </thead>
              <tbody>
                {data.services.map((svc) => (
                  <tr key={svc.id} className="border-b border-border last:border-0">
                    <td className="px-4 py-3 font-medium">{svc.name}</td>
                    <td className="px-4 py-3 text-right">{svc.total}</td>
                    <td className="px-4 py-3 text-right">{svc.completed}</td>
                    <td className="px-4 py-3 text-right font-medium">{(svc.revenue / 100).toLocaleString("ru")} ₽</td>
                    <td className="px-4 py-3 text-right">
                      <Badge variant={svc.conversion > 70 ? "default" : "secondary"}>{svc.conversion}%</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function KpiCard({ title, value, change, negative }: { title: string; value: string; change?: number; negative?: boolean }) {
  return (
    <Card className="border-border/50">
      <CardHeader className="pb-1">
        <CardTitle className="text-xs font-medium text-muted-foreground">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-lg font-bold">{value}</p>
        {change !== undefined && (
          <div className={`flex items-center gap-1 text-xs mt-0.5 ${change >= 0 ? (negative ? "text-destructive" : "text-green-600") : (negative ? "text-green-600" : "text-destructive")}`}>
            {change >= 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
            {Math.abs(change)}%
          </div>
        )}
      </CardContent>
    </Card>
  );
}
