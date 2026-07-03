import { getActiveTenant, type TenantContext } from "@/lib/auth-helpers";
import { getTenantStaff } from "@/lib/actions/staff";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { TelegramSettingsClient } from "./telegram-client";

export default async function TelegramSettingsPage() {
  const tenant = (await getActiveTenant()) as TenantContext | null;
  if (!tenant) return null;

  const staff = await getTenantStaff(tenant.id);

  return (
    <div className="space-y-6">
      <Card className="border-border/50">
        <CardHeader>
          <CardTitle className="text-base">Telegram-уведомления</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground mb-4">
            Мастера могут подключить Telegram-уведомления о новых записях, отменах и напоминаниях.
            Каждый сотрудник подключает бота индивидуально через раздел настроек профиля.
          </p>
          <div className="divide-y divide-border">
            {staff.map((m) => (
              <div key={m.id} className="flex items-center justify-between py-3">
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-2">
                    <div className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: m.staff?.colorTag ?? "#D45D3D" }} />
                    <span className="text-sm font-medium">{m.user.name}</span>
                  </div>
                  <span className="text-xs text-muted-foreground">{m.staff?.specialization ?? ""}</span>
                </div>
                <div className="flex items-center gap-2">
                  {m.user.telegramChatId ? (
                    <Badge className="bg-green-100 text-green-700">Подключён</Badge>
                  ) : (
                    <Badge variant="secondary">Не подключён</Badge>
                  )}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card className="border-border/50">
        <CardHeader>
          <CardTitle className="text-base">Подключить Telegram</CardTitle>
        </CardHeader>
        <CardContent>
          <TelegramSettingsClient />
        </CardContent>
      </Card>
    </div>
  );
}
