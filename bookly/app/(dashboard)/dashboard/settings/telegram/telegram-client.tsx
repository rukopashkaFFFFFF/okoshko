"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";

export function TelegramSettingsClient() {
  const [link, setLink] = useState("");
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  async function generateLink() {
    setLoading(true);
    const res = await fetch("/api/telegram/link");
    const data = await res.json();
    setLink(data.deepLink ?? "");
    setLoading(false);
  }

  async function copyLink() {
    await navigator.clipboard.writeText(link);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">
        Нажмите кнопку, чтобы получить ссылку для подключения Telegram-бота.
        Откройте её на телефоне, чтобы привязать аккаунт.
      </p>
      {!link ? (
        <Button onClick={generateLink} disabled={loading}>
          {loading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
          Получить ссылку
        </Button>
      ) : (
        <div className="flex items-center gap-2">
          <input
            readOnly
            value={link}
            className="flex-1 rounded-md border border-input bg-background px-3 py-2 text-sm"
            onClick={(e) => e.currentTarget.select()}
          />
          <Button variant="secondary" onClick={copyLink}>
            {copied ? "Скопировано" : "Копировать"}
          </Button>
        </div>
      )}
    </div>
  );
}
