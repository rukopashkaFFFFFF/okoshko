"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { registerTenant } from "@/lib/actions/auth";

export function RegisterForm() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const form = new FormData(e.currentTarget);
    const companyName = form.get("companyName") as string;
    const companySlug = (form.get("companySlug") as string).toLowerCase().replace(/[^a-z0-9-]/g, "-");
    const adminName = form.get("adminName") as string;
    const adminEmail = form.get("adminEmail") as string;
    const adminPhone = form.get("adminPhone") as string;
    const password = form.get("password") as string;

    const result = await registerTenant({
      companyName,
      companySlug,
      adminName,
      adminEmail,
      adminPhone,
      password,
    });

    if (result.error) {
      setError(result.error);
      setLoading(false);
      return;
    }

    const signInResult = await signIn("credentials", {
      email: adminEmail,
      password,
      redirect: false,
    });

    if (signInResult?.error) {
      setError("Аккаунт создан, но не удалось выполнить вход. Попробуйте войти.");
      setLoading(false);
      return;
    }

    router.push("/onboarding");
    router.refresh();
  }

  return (
    <Card className="border-border/50 shadow-sm">
      <CardContent className="pt-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="companyName">Название салона / компании</Label>
            <Input id="companyName" name="companyName" required placeholder="Барбершоп «Брутал»" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="companySlug">Адрес страницы записи</Label>
            <div className="flex items-center gap-1 text-sm text-muted-foreground">
              <span>bookly.app/</span>
              <Input id="companySlug" name="companySlug" required placeholder="brutal" className="flex-1" />
            </div>
          </div>

          <hr className="border-border" />

          <div className="space-y-2">
            <Label htmlFor="adminName">Ваше имя</Label>
            <Input id="adminName" name="adminName" required placeholder="Александр" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="adminEmail">Email</Label>
            <Input id="adminEmail" name="adminEmail" type="email" required placeholder="alex@example.com" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="adminPhone">Телефон</Label>
            <Input id="adminPhone" name="adminPhone" type="tel" placeholder="+7 (999) 123-45-67" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">Пароль</Label>
            <Input id="password" name="password" type="password" required minLength={6} placeholder="Минимум 6 символов" />
          </div>

          {error && <p className="text-sm text-destructive">{error}</p>}

          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? "Создание..." : "Создать аккаунт"}
          </Button>
          <p className="text-center text-sm text-muted-foreground">
            Уже есть аккаунт?{" "}
            <a href="/auth/login" className="text-brand-600 hover:text-brand-500">
              Войти
            </a>
          </p>
        </form>
      </CardContent>
    </Card>
  );
}
