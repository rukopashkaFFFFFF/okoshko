import { getActiveTenant, type TenantContext } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";

export default async function FinancePage() {
  const tenant = (await getActiveTenant()) as TenantContext | null;
  if (!tenant) return null;

  const payments = await prisma.payment.findMany({
    where: { tenantId: tenant.id },
    include: {
      booking: {
        include: {
          client: { select: { name: true } },
          staff: { include: { membership: { include: { user: { select: { name: true } } } } } },
          service: { select: { name: true } },
        },
      },
    },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  const totalIncome = payments
    .filter((p) => p.status === "SUCCEEDED")
    .reduce((sum, p) => sum + Number(p.amount), 0);

  const tipTotal = payments
    .filter((p) => p.type === "TIP" && p.status === "SUCCEEDED")
    .reduce((sum, p) => sum + Number(p.amount), 0);

  const statusLabel: Record<string, string> = {
    PENDING: "Ожидает",
    SUCCEEDED: "Успешно",
    CANCELLED: "Отменён",
    FAILED: "Ошибка",
  };

  const typeLabel: Record<string, string> = {
    PREPAYMENT: "Предоплата",
    TIP: "Чаевые",
    FULL: "Полная оплата",
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="border-border/50">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Всего получено</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{(totalIncome / 100).toLocaleString("ru")} ₽</p>
          </CardContent>
        </Card>
        <Card className="border-border/50">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Чаевые</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-brand-600">{(tipTotal / 100).toLocaleString("ru")} ₽</p>
          </CardContent>
        </Card>
        <Card className="border-border/50">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Всего транзакций</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{payments.length}</p>
          </CardContent>
        </Card>
      </div>

      <Card className="border-border/50">
        <CardHeader>
          <CardTitle className="text-base">История платежей</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Дата</TableHead>
                <TableHead>Тип</TableHead>
                <TableHead>Клиент</TableHead>
                <TableHead>Услуга</TableHead>
                <TableHead>Мастер</TableHead>
                <TableHead>Сумма</TableHead>
                <TableHead>Статус</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {payments.map((p) => (
                <TableRow key={p.id}>
                  <TableCell className="text-sm">
                    {new Date(p.createdAt).toLocaleDateString("ru")}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="text-xs">{typeLabel[p.type] ?? p.type}</Badge>
                  </TableCell>
                  <TableCell className="text-sm">{p.booking?.client.name ?? "—"}</TableCell>
                  <TableCell className="text-sm">{p.booking?.service.name ?? "—"}</TableCell>
                  <TableCell className="text-sm">{p.booking?.staff.membership.user.name ?? "—"}</TableCell>
                  <TableCell className="text-sm font-medium">
                    {(Number(p.amount) / 100).toLocaleString("ru")} ₽
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={p.status === "SUCCEEDED" ? "default" : "secondary"}
                      className="text-xs"
                    >
                      {statusLabel[p.status] ?? p.status}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
              {payments.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} className="text-center text-sm text-muted-foreground py-8">
                    Нет платежей
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
