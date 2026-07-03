import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function NotificationsSettingsPage() {
  const channels = [
    { name: "Push-уведомления", channel: "PUSH", enabled: true },
    { name: "Telegram", channel: "TELEGRAM", enabled: true },
    { name: "Email", channel: "EMAIL", enabled: true },
    { name: "SMS", channel: "SMS", enabled: false, stub: true },
    { name: "WhatsApp", channel: "WHATSAPP", enabled: false, stub: true },
  ];

  return (
    <div className="space-y-6">
      <Card className="border-border/50">
        <CardHeader>
          <CardTitle className="text-base">Каналы уведомлений</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="divide-y divide-border">
            {channels.map((ch) => (
              <div key={ch.channel} className="flex items-center justify-between py-3">
                <div>
                  <p className="text-sm font-medium">{ch.name}</p>
                  {ch.stub && (
                    <p className="text-xs text-muted-foreground">
                      Интеграция будет подключена позже — интерфейс готов
                    </p>
                  )}
                </div>
                <Badge variant={ch.enabled ? "default" : "secondary"}>
                  {ch.enabled ? "Активен" : "Отключён"}
                </Badge>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card className="border-border/50">
        <CardHeader>
          <CardTitle className="text-base">События</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2 text-sm">
            <div className="flex items-center justify-between py-2 border-b border-border">
              <span>Новая запись</span>
              <span className="text-muted-foreground">Push, Telegram, Email</span>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-border">
              <span>Отмена записи</span>
              <span className="text-muted-foreground">Push, Telegram</span>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-border">
              <span>Напоминание за 24 часа</span>
              <span className="text-muted-foreground">Push, Telegram, Email</span>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-border">
              <span>Напоминание за 2 часа</span>
              <span className="text-muted-foreground">Push, Telegram</span>
            </div>
            <div className="flex items-center justify-between py-2">
              <span>Запрос отзыва</span>
              <span className="text-muted-foreground">Push, Telegram</span>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="border-border/50">
        <CardHeader>
          <CardTitle className="text-base">Шаблоны сообщений</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Редактирование шаблонов с плейсхолдерами ({`{client_name}`}, {`{service_name}`}, {`{time}`}) будет доступно в следующем обновлении.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
