import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function SettingsPage() {
  return (
    <Card className="border-border/50">
      <CardHeader>
        <CardTitle>Основные настройки</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground">Настройки салона будут доступны здесь.</p>
      </CardContent>
    </Card>
  );
}
