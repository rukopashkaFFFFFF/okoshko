"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const TIP_PRESETS = [200, 300, 500, 1000];

export function TipForm({
  bookingId,
  staffName,
  serviceName,
}: {
  bookingId: string;
  staffName: string;
  serviceName: string;
}) {
  const [amount, setAmount] = useState<number | "custom">(300);
  const [customAmount, setCustomAmount] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const finalAmount = amount === "custom" ? Number(customAmount) : amount;
    if (!finalAmount || finalAmount < 10) {
      setError("Минимальная сумма чаевых — 10 ₽");
      setLoading(false);
      return;
    }

    const res = await fetch("/api/payments/create", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "tip", bookingId, amount: finalAmount }),
    });

    const data = await res.json();
    if (data.error) {
      setError(data.error);
      setLoading(false);
      return;
    }

    if (data.confirmationUrl) {
      window.location.href = data.confirmationUrl;
    }
  }

  return (
    <Card className="border-border/50 shadow-sm">
      <CardContent className="pt-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="text-center">
            <p className="text-sm text-muted-foreground">Оставьте чаевые</p>
            <p className="text-lg font-semibold mt-1">{staffName}</p>
            <p className="text-xs text-muted-foreground">{serviceName}</p>
          </div>

          <div className="flex gap-2">
            {TIP_PRESETS.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setAmount(p)}
                className={`flex-1 rounded-lg border py-3 text-center text-sm font-medium transition-colors ${
                  amount === p
                    ? "border-brand-500 bg-brand-50 text-brand-700"
                    : "border-border hover:border-brand-300"
                }`}
              >
                {p} ₽
              </button>
            ))}
          </div>

          <div className="space-y-1">
            <Label>Своя сумма</Label>
            <Input
              type="number"
              placeholder="Введите сумму"
              value={amount === "custom" ? customAmount : ""}
              onChange={(e) => {
                setAmount("custom");
                setCustomAmount(e.target.value);
              }}
            />
          </div>

          {error && <p className="text-sm text-destructive">{error}</p>}

          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? "Переход к оплате..." : `Оплатить ${amount === "custom" ? customAmount || "" : amount} ₽`}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
