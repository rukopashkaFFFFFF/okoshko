"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);

  const [salonData, setSalonData] = useState({
    address: "",
    phone: "",
    description: "",
    timezone: "Europe/Moscow",
  });

  const steps = [
    { num: 1, label: "Данные салона" },
    { num: 2, label: "Первая услуга" },
    { num: 3, label: "Первый мастер" },
    { num: 4, label: "Готово!" },
  ];

  async function handleNext() {
    if (step === 1) {
      setStep(2);
      return;
    }
    if (step === 2) {
      setStep(3);
      return;
    }
    if (step === 3) {
      setStep(4);
      return;
    }
    if (step === 4) {
      setLoading(true);
      router.push("/dashboard");
      router.refresh();
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-surface px-4">
      <div className="w-full max-w-lg">
        <div className="mb-8 text-center">
          <h1 className="text-xl font-bold text-brand-600">BOOKLY</h1>
          <p className="mt-1 text-sm text-muted-foreground">Настройка вашего салона</p>
        </div>

        <div className="mb-8 flex items-center justify-center gap-2">
          {steps.map((s) => (
            <div key={s.num} className="flex items-center gap-2">
              <div
                className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-medium ${
                  step >= s.num
                    ? "bg-brand-600 text-white"
                    : "bg-muted text-muted-foreground"
                }`}
              >
                {s.num}
              </div>
              <span
                className={`text-sm ${
                  step === s.num ? "font-medium text-foreground" : "text-muted-foreground"
                }`}
              >
                {s.label}
              </span>
              {s.num < 4 && <div className="h-px w-6 bg-border" />}
            </div>
          ))}
        </div>

        <Card className="border-border/50 shadow-sm">
          <CardContent className="pt-6">
            {step === 1 && (
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="address">Адрес салона</Label>
                  <Input
                    id="address"
                    value={salonData.address}
                    onChange={(e) => setSalonData({ ...salonData, address: e.target.value })}
                    placeholder="г. Москва, ул. Тверская, 15"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone">Телефон</Label>
                  <Input
                    id="phone"
                    value={salonData.phone}
                    onChange={(e) => setSalonData({ ...salonData, phone: e.target.value })}
                    placeholder="+7 (495) 123-45-67"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="description">Описание</Label>
                  <Textarea
                    id="description"
                    value={salonData.description}
                    onChange={(e) => setSalonData({ ...salonData, description: e.target.value })}
                    placeholder="Расскажите о вашем салоне..."
                    rows={3}
                  />
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  Добавьте вашу первую услугу. Остальные можно будет добавить позже в настройках.
                </p>
                <div className="space-y-2">
                  <Label htmlFor="serviceName">Название услуги</Label>
                  <Input id="serviceName" placeholder="Мужская стрижка" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="duration">Длительность (мин)</Label>
                    <Input id="duration" type="number" placeholder="30" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="price">Цена (₽)</Label>
                    <Input id="price" type="number" placeholder="1200" />
                  </div>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  Добавьте первого мастера. Пригласить остальных можно будет в разделе &laquo;Команда&raquo;.
                </p>
                <div className="space-y-2">
                  <Label htmlFor="masterName">Имя мастера</Label>
                  <Input id="masterName" placeholder="Иван Петров" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="masterPhone">Телефон</Label>
                  <Input id="masterPhone" placeholder="+7 (999) 123-45-67" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="masterSpecialization">Специализация</Label>
                  <Input id="masterSpecialization" placeholder="Барбер" />
                </div>
              </div>
            )}

            {step === 4 && (
              <div className="space-y-4 text-center">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-brand-100">
                  <span className="text-2xl">&#10003;</span>
                </div>
                <h2 className="text-lg font-semibold">Всё готово!</h2>
                <p className="text-sm text-muted-foreground">
                  Ваш салон настроен. Теперь вы можете управлять расписанием, добавлять услуги и мастеров, а также просматривать публичную страницу записи.
                </p>
                <div className="rounded-lg bg-muted p-3 text-sm">
                  <p className="text-muted-foreground">Ваша публичная ссылка:</p>
                  <a href="#" className="font-medium text-brand-600 hover:text-brand-500">
                    bookly.app/brutal
                  </a>
                </div>
              </div>
            )}

            <div className="mt-6 flex justify-between">
              {step > 1 && step < 4 ? (
                <Button variant="ghost" onClick={() => setStep(step - 1)}>
                  Назад
                </Button>
              ) : (
                <div />
              )}
              <Button onClick={handleNext} disabled={loading}>
                {step === 4 ? "Перейти в дашборд" : "Продолжить"}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
