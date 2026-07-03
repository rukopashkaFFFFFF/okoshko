"use client";

/* eslint-disable @next/next/no-img-element */

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Checkbox } from "@/components/ui/checkbox";
import { Loader2, Clock, MapPin, Star } from "lucide-react";

interface TenantData {
  id: string;
  name: string;
  slug: string;
  address: string | null;
  phone: string | null;
  description: string | null;
  logoUrl: string | null;
  coverUrl: string | null;
  workingHours: Record<string, { start: string; end: string }> | null;
  serviceCategories: Array<{
    id: string;
    name: string;
    sortOrder: number;
    services: Array<{
      id: string;
      name: string;
      description: string | null;
      durationMinutes: number;
      price: number;
      prepaymentType: string;
      prepaymentValue: number | null;
      staff: Array<{
        staff: {
          id: string;
          colorTag: string;
          membership: { user: { name: string; avatarUrl: string | null } };
        };
      }>;
    }>;
  }>;
  reviews: Array<{
    id: string;
    rating: number;
    text: string | null;
    staff: { membership: { user: { name: string } } } | null;
  }>;
}

interface Slot {
  start: string;
  end: string;
}

export function BookingWizard({ tenant }: { tenant: TenantData }) {
  const [step, setStep] = useState(1);
  const [selectedService, setSelectedService] = useState<string | null>(null);
  const [selectedStaff, setSelectedStaff] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState<string>("");
  const [selectedSlot, setSelectedSlot] = useState<Slot | null>(null);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [clientData, setClientData] = useState({ name: "", phone: "", email: "" });
  const [consentPD, setConsentPD] = useState(false);
  const [consentMarketing, setConsentMarketing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  const allServices = tenant.serviceCategories.flatMap((c) => c.services);

  async function loadSlots(staffId: string, date: string, serviceId: string) {
    setLoadingSlots(true);
    const res = await fetch(`/api/bookings/available-slots?staffId=${staffId}&date=${date}&serviceId=${serviceId}`);
    const data = await res.json();
    setSlots(data.slots ?? []);
    setLoadingSlots(false);
  }

  async function handleConfirm() {
    if (!selectedService || !selectedStaff || !selectedSlot) return;
    setSubmitting(true);
    setError("");

    const service = allServices.find((s) => s.id === selectedService);
    if (!service) return;

    const res = await fetch("/api/bookings/public", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        tenantId: tenant.id,
        serviceId: selectedService,
        staffId: selectedStaff,
        startAt: selectedSlot.start,
        endAt: selectedSlot.end,
        clientName: clientData.name,
        clientPhone: clientData.phone,
        clientEmail: clientData.email,
        consentPD,
        consentMarketing,
      }),
    });

    const data = await res.json();
    if (data.error) {
      setError(data.error);
      setSubmitting(false);
      return;
    }

    const hasPrepayment = service.prepaymentType !== "NONE" && service.prepaymentValue;
    if (hasPrepayment && data.bookingId) {
      const payRes = await fetch("/api/payments/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "prepayment", bookingId: data.bookingId }),
      });
      const payData = await payRes.json();
      if (payData.confirmationUrl) {
        window.location.href = payData.confirmationUrl;
        return;
      }
    }

    setDone(true);
    setSubmitting(false);
  }

  const formatPrice = (price: number) => `${price.toLocaleString("ru")} ₽`;

  if (done) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Card className="w-full max-w-md border-border/50">
          <CardContent className="pt-8 text-center space-y-4">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-100">
              <span className="text-2xl text-green-600">&#10003;</span>
            </div>
            <h2 className="text-xl font-semibold">Запись подтверждена!</h2>
            <p className="text-sm text-muted-foreground">Мы отправили уведомление мастеру. Ждём вас!</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-8 text-center">
        {tenant.logoUrl && (
          <img src={tenant.logoUrl} alt={tenant.name} className="h-14 mx-auto mb-3" />
        )}
        <h1 className="text-2xl font-bold text-foreground">{tenant.name}</h1>
        {tenant.address && (
          <p className="text-sm text-muted-foreground flex items-center justify-center gap-1 mt-1">
            <MapPin className="h-3 w-3" /> {tenant.address}
          </p>
        )}
      </div>

      {/* Steps */}
      <div className="mb-6 flex items-center justify-center gap-2 text-sm">
        {["Услуга", "Мастер", "Время", "Данные"].map((label, i) => (
          <div key={label} className={`flex items-center gap-2 ${step > i + 1 ? "text-brand-600" : step === i + 1 ? "text-foreground font-medium" : "text-muted-foreground"}`}>
            <div className={`flex h-7 w-7 items-center justify-center rounded-full text-xs ${step > i + 1 ? "bg-brand-600 text-white" : step === i + 1 ? "bg-brand-100 text-brand-700" : "bg-muted"}`}>
              {i + 1}
            </div>
            <span>{label}</span>
            {i < 3 && <div className="h-px w-6 bg-border" />}
          </div>
        ))}
      </div>

      <Card className="border-border/50">
        <CardContent className="pt-6">
          {step === 1 && (
            <div className="space-y-4">
              <h2 className="text-lg font-semibold mb-4">Выберите услугу</h2>
              {tenant.serviceCategories.map((cat) => (
                <div key={cat.id}>
                  <h3 className="text-sm font-medium text-muted-foreground mb-2">{cat.name}</h3>
                  <div className="space-y-2">
                    {cat.services.map((svc) => (
                      <button
                        key={svc.id}
                        onClick={() => { setSelectedService(svc.id); setSelectedStaff(null); setStep(2); }}
                        className={`w-full flex items-center justify-between rounded-lg border p-4 text-left transition-colors hover:border-brand-300 ${selectedService === svc.id ? "border-brand-500 bg-brand-50" : "border-border"}`}
                      >
                        <div>
                          <p className="font-medium text-sm">{svc.name}</p>
                          <p className="text-xs text-muted-foreground flex items-center gap-2 mt-0.5">
                            <Clock className="h-3 w-3" /> {svc.durationMinutes} мин
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold text-brand-600">{formatPrice(svc.price)}</p>
                          {svc.prepaymentType !== "NONE" && (
                            <Badge variant="outline" className="text-[10px] mt-1">Предоплата</Badge>
                          )}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {step === 2 && selectedService && (
            <div className="space-y-4">
              <h2 className="text-lg font-semibold">Выберите мастера</h2>
              <p className="text-sm text-muted-foreground">Можно выбрать любого свободного мастера</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  onClick={() => {
                    const svc = allServices.find((s) => s.id === selectedService);
                    if (svc && svc.staff[0]) {
                      setSelectedStaff(svc.staff[0].staff.id);
                    }
                    setStep(3);
                  }}
                  className="rounded-lg border border-border p-4 text-left hover:border-brand-300 transition-colors"
                >
                  <p className="font-medium text-sm">Любой свободный мастер</p>
                  <p className="text-xs text-muted-foreground mt-1">Назначат ближайшего доступного</p>
                </button>
                {allServices.find((s) => s.id === selectedService)?.staff.map((ss) => (
                  <button
                    key={ss.staff.id}
                    onClick={() => { setSelectedStaff(ss.staff.id); setStep(3); }}
                    className="rounded-lg border border-border p-4 text-left hover:border-brand-300 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <Avatar className="h-10 w-10">
                        <AvatarFallback style={{ backgroundColor: ss.staff.colorTag, color: "#fff" }}>
                          {ss.staff.membership.user.name.charAt(0)}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="text-sm font-medium">{ss.staff.membership.user.name}</p>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 3 && selectedStaff && selectedService && (
            <div className="space-y-4">
              <h2 className="text-lg font-semibold">Выберите дату и время</h2>
              <div className="flex gap-2 overflow-x-auto pb-2">
                {Array.from({ length: 14 }, (_, i) => {
                  const d = new Date();
                  d.setDate(d.getDate() + i);
                  return d;
                }).map((d) => (
                  <button
                    key={d.toISOString()}
                    onClick={() => {
                      setSelectedDate(d.toISOString().split("T")[0]);
                      loadSlots(selectedStaff, d.toISOString().split("T")[0], selectedService);
                    }}
                    className={`shrink-0 rounded-lg border px-4 py-2 text-center text-sm transition-colors ${selectedDate === d.toISOString().split("T")[0] ? "border-brand-500 bg-brand-50 text-brand-700" : "border-border hover:border-brand-300"}`}
                  >
                    <div className="text-xs text-muted-foreground">{d.toLocaleDateString("ru", { weekday: "short" })}</div>
                    <div className="font-medium">{d.getDate()}</div>
                    <div className="text-xs text-muted-foreground">{d.toLocaleDateString("ru", { month: "short" })}</div>
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-4 sm:grid-cols-6 gap-2 mt-2">
                {loadingSlots && <Loader2 className="h-5 w-5 animate-spin text-muted-foreground col-span-full mx-auto" />}
                {!loadingSlots && slots.length === 0 && selectedDate && (
                  <p className="text-sm text-muted-foreground col-span-full text-center py-4">Нет свободных слотов на этот день</p>
                )}
                {slots.map((slot, i) => {
                  const start = new Date(slot.start);
                  return (
                    <button
                      key={i}
                      onClick={() => setSelectedSlot(slot)}
                      className={`rounded-lg border px-3 py-2 text-center text-sm transition-colors ${selectedSlot?.start === slot.start ? "border-brand-500 bg-brand-50 text-brand-700" : "border-border hover:border-brand-300"}`}
                    >
                      {start.toLocaleTimeString("ru", { hour: "2-digit", minute: "2-digit" })}
                    </button>
                  );
                })}
              </div>
              {selectedSlot && (
                <Button onClick={() => setStep(4)} className="w-full">
                  Продолжить
                </Button>
              )}
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4">
              <h2 className="text-lg font-semibold">Ваши контактные данные</h2>
              <div className="space-y-3">
                <div className="space-y-1">
                  <Label>Имя</Label>
                  <Input value={clientData.name} onChange={(e) => setClientData({ ...clientData, name: e.target.value })} placeholder="Иван" required />
                </div>
                <div className="space-y-1">
                  <Label>Телефон *</Label>
                  <Input value={clientData.phone} onChange={(e) => setClientData({ ...clientData, phone: e.target.value })} placeholder="+7 (999) 123-45-67" required />
                </div>
                <div className="space-y-1">
                  <Label>Email</Label>
                  <Input value={clientData.email} onChange={(e) => setClientData({ ...clientData, email: e.target.value })} placeholder="ivan@example.com" type="email" />
                </div>
              </div>

              <hr className="border-border" />

              <div className="space-y-3 text-sm">
                <label className="flex items-start gap-2">
                  <Checkbox checked={consentPD} onCheckedChange={(v) => setConsentPD(v as boolean)} />
                  <span className="text-muted-foreground">
                    Согласен на обработку персональных данных
                  </span>
                </label>
                <label className="flex items-start gap-2">
                  <Checkbox checked={consentMarketing} onCheckedChange={(v) => setConsentMarketing(v as boolean)} />
                  <span className="text-muted-foreground">
                    Согласен на получение информационных рассылок
                  </span>
                </label>
              </div>

              {error && <p className="text-sm text-destructive">{error}</p>}

              <div className="flex gap-3">
                <Button variant="ghost" onClick={() => setStep(3)}>Назад</Button>
                <Button onClick={handleConfirm} className="flex-1" disabled={!clientData.name || !clientData.phone || !consentPD || submitting}>
                  {submitting ? "Оформление..." : "Подтвердить запись"}
                </Button>
              </div>
            </div>
          )}

          {step > 1 && step < 4 && (
            <div className="mt-4">
              <Button variant="ghost" onClick={() => setStep(step - 1)}>
                Назад
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Reviews */}
      {tenant.reviews.length > 0 && (
        <div className="mt-8">
          <h3 className="text-lg font-semibold mb-4">Отзывы</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {tenant.reviews.map((r) => (
              <Card key={r.id} className="border-border/50">
                <CardContent className="pt-4">
                  <div className="flex items-center gap-1 mb-1">
                    {Array.from({ length: 5 }, (_, i) => (
                      <Star key={i} className={`h-3 w-3 ${i < r.rating ? "fill-amber-400 text-amber-400" : "text-muted"}`} />
                    ))}
                  </div>
                  <p className="text-sm">{r.text}</p>
                  {r.staff && (
                    <p className="text-xs text-muted-foreground mt-1">— {r.staff.membership.user.name}</p>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
