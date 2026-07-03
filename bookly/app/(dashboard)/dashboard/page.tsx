import { auth } from "@/auth";
import { getActiveTenant } from "@/lib/auth-helpers";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function DashboardHome() {
  const session = await auth();
  const tenant = await getActiveTenant();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-heading font-bold text-foreground">
          {tenant ? tenant.name : "Дашборд"}
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Добро пожаловать, {session?.user?.name}
        </p>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Записей сегодня" value="—" />
        <StatCard title="Выручка сегодня" value="— ₽" />
        <StatCard title="Активных клиентов" value="—" />
        <StatCard title="Загрузка мастеров" value="—%" />
      </div>
      <Card className="border-border/50">
        <CardHeader>
          <CardTitle className="text-base">Аналитика появится в Этапе 8</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex h-48 items-center justify-center rounded-lg border-2 border-dashed border-border">
            <p className="text-sm text-muted-foreground">Графики и статистика будут здесь</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function StatCard({ title, value }: { title: string; value: string }) {
  return (
    <Card className="border-border/50">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-2xl font-bold text-foreground">{value}</p>
      </CardContent>
    </Card>
  );
}
