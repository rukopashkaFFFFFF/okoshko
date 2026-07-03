"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ChevronLeft, ChevronRight, Loader2 } from "lucide-react";

interface StaffMember {
  id: string;
  user: { name: string };
  staff: { id: string; colorTag: string; specialization: string | null };
}

interface Booking {
  id: string;
  startAt: string;
  endAt: string;
  status: string;
  client: { name: string; phone: string };
  service: { name: string; durationMinutes: number };
  staffId: string;
}

const STATUS_COLORS: Record<string, string> = {
  PENDING: "bg-amber-100 border-amber-300 text-amber-800",
  CONFIRMED: "bg-blue-100 border-blue-300 text-blue-800",
  COMPLETED: "bg-green-100 border-green-300 text-green-800",
  CANCELLED: "bg-zinc-100 border-zinc-300 text-zinc-500 line-through",
  NO_SHOW: "bg-red-100 border-red-300 text-red-800",
};
const STATUS_LABELS: Record<string, string> = {
  PENDING: "Ожидает",
  CONFIRMED: "Подтверждена",
  COMPLETED: "Выполнена",
  CANCELLED: "Отменена",
  NO_SHOW: "Не пришёл",
};

export function CalendarClient({ staff }: { staff: StaffMember[] }) {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [viewMode, setViewMode] = useState<"day" | "week">("week");
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);

  const weekStart = new Date(currentDate);
  weekStart.setDate(weekStart.getDate() - weekStart.getDay());
  weekStart.setHours(0, 0, 0, 0);
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekEnd.getDate() + 7);

  const days = viewMode === "week"
    ? Array.from({ length: 7 }, (_, i) => {
        const d = new Date(weekStart);
        d.setDate(d.getDate() + i);
        return d;
      })
    : [currentDate];

  function loadBookings() {
    setLoading(true);
    const params = new URLSearchParams({
      dateFrom: weekStart.toISOString(),
      dateTo: weekEnd.toISOString(),
    });
    fetch(`/api/bookings?${params}`)
      .then((r) => r.json())
      .then((data) => {
        Promise.resolve().then(() => {
          setBookings(data.bookings ?? []);
          setLoading(false);
        });
      });
  }

  function changeWeek(dir: number) {
    const d = new Date(currentDate);
    d.setDate(d.getDate() + dir * (viewMode === "week" ? 7 : 1));
    setCurrentDate(d);
    // Load will be triggered by the click handler
    setTimeout(loadBookings, 0);
  }

  // Initial load
  if (bookings.length === 0 && loading) {
    setTimeout(loadBookings, 0);
  }

  async function handleStatusChange(bookingId: string, status: string) {
    await fetch("/api/bookings/status", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bookingId, status }),
    });
    loadBookings();
    setSelectedBooking(null);
  }

  function getBookingPosition(booking: Booking, day: Date) {
    const start = new Date(booking.startAt);
    const end = new Date(booking.endAt);
    if (start.toDateString() !== day.toDateString()) return null;

    const startMin = start.getHours() * 60 + start.getMinutes();
    const endMin = end.getHours() * 60 + end.getMinutes();
    const dayStartMin = 9 * 60;
    const totalMin = 10 * 60;

    const top = ((startMin - dayStartMin) / totalMin) * 100;
    const height = ((endMin - startMin) / totalMin) * 100;

    return { top: `${top}%`, height: `${height}%` };
  }

  const hours = Array.from({ length: 10 }, (_, i) => i + 9);
  const staffList = staff.filter((m) => m.staff);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={() => changeWeek(-1)}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="text-sm font-medium">
            {days[0].toLocaleDateString("ru", { day: "numeric", month: "long" })}
            {days.length > 1
              ? ` — ${days[days.length - 1].toLocaleDateString("ru", { day: "numeric", month: "long" })}`
              : ""}
          </span>
          <Button variant="ghost" size="sm" onClick={() => changeWeek(1)}>
            <ChevronRight className="h-4 w-4" />
          </Button>
          <Button variant="outline" size="sm" onClick={() => { setCurrentDate(new Date()); setTimeout(loadBookings, 0); }}>
            Сегодня
          </Button>
        </div>
        <div className="flex gap-1">
          <Button variant={viewMode === "day" ? "default" : "ghost"} size="sm" onClick={() => { setViewMode("day"); setTimeout(loadBookings, 0); }}>День</Button>
          <Button variant={viewMode === "week" ? "default" : "ghost"} size="sm" onClick={() => { setViewMode("week"); setTimeout(loadBookings, 0); }}>Неделя</Button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <div className="min-w-[600px]" style={{ display: "grid", gridTemplateColumns: `60px repeat(${days.length * staffList.length || 1}, 1fr)` }}>
          <div className="sticky left-0 bg-surface" />
          {days.map((day) =>
            staffList.map((sm) => (
              <div key={`${day.toISOString()}-${sm.id}`} className="px-1 text-center text-xs text-muted-foreground truncate border-r border-border py-1">
                {day.toLocaleDateString("ru", { weekday: "short" })}
                <br />
                {sm.user.name.split(" ")[0]}
              </div>
            ))
          )}

          {hours.map((hour) => (
            <>
              <div key={`time-${hour}`} className="text-xs text-muted-foreground text-right pr-2 border-t border-border" style={{ height: "60px", lineHeight: "60px" }}>
                {hour}:00
              </div>
              {days.map((day) =>
                staffList.map((staffMember) => (
                  <div
                    key={`cell-${hour}-${day.toISOString()}-${staffMember.id}`}
                    className="border-t border-l border-border relative"
                    style={{ height: "60px" }}
                  >
                    {bookings
                      .filter((b) => b.staffId === staffMember.staff?.id)
                      .map((b) => {
                        const pos = getBookingPosition(b, day);
                        if (!pos) return null;
                        if (new Date(b.startAt).getHours() !== hour) return null;

                        return (
                          <button
                            key={b.id}
                            onClick={() => setSelectedBooking(b)}
                            className={`absolute left-0.5 right-0.5 rounded border px-1 text-[10px] leading-tight text-left overflow-hidden cursor-pointer transition-opacity hover:opacity-80 ${STATUS_COLORS[b.status] || ""}`}
                            style={{ top: pos.top, height: pos.height, minHeight: "20px" }}
                          >
                            {b.client.name.split(" ")[0]}
                            <br />
                            {b.service.name}
                          </button>
                        );
                      })}
                  </div>
                ))
              )}
            </>
          ))}
        </div>
      </div>

      {loading && (
        <div className="flex justify-center py-4">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      )}

      <Dialog open={!!selectedBooking} onOpenChange={(o) => !o && setSelectedBooking(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Детали записи</DialogTitle>
          </DialogHeader>
          {selectedBooking && (
            <div className="space-y-3">
              <div className="text-sm">
                <span className="text-muted-foreground">Клиент: </span>
                <span className="font-medium">{selectedBooking.client.name}</span>
                <br />
                <span className="text-muted-foreground">Телефон: </span>
                <span>{selectedBooking.client.phone}</span>
                <br />
                <span className="text-muted-foreground">Услуга: </span>
                <span>{selectedBooking.service.name}</span>
                <br />
                <span className="text-muted-foreground">Время: </span>
                <span>
                  {new Date(selectedBooking.startAt).toLocaleTimeString("ru", { hour: "2-digit", minute: "2-digit" })}
                  {" — "}
                  {new Date(selectedBooking.endAt).toLocaleTimeString("ru", { hour: "2-digit", minute: "2-digit" })}
                </span>
                <br />
                <span className="text-muted-foreground">Статус: </span>
                <Badge variant="outline">{STATUS_LABELS[selectedBooking.status]}</Badge>
              </div>

              {selectedBooking.status === "PENDING" && (
                <div className="flex gap-2">
                  <Button size="sm" onClick={() => handleStatusChange(selectedBooking.id, "CONFIRMED")}>
                    Подтвердить
                  </Button>
                  <Button size="sm" variant="destructive" onClick={() => handleStatusChange(selectedBooking.id, "CANCELLED")}>
                    Отменить
                  </Button>
                </div>
              )}
              {selectedBooking.status === "CONFIRMED" && (
                <div className="flex gap-2">
                  <Button size="sm" onClick={() => handleStatusChange(selectedBooking.id, "COMPLETED")}>
                    Завершить
                  </Button>
                  <Button size="sm" variant="secondary" onClick={() => handleStatusChange(selectedBooking.id, "NO_SHOW")}>
                    Не пришёл
                  </Button>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
