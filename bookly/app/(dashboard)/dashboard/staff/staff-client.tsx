"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Plus } from "lucide-react";

interface StaffMember {
  id: string;
  role: string;
  user: { id: string; name: string; email: string; avatarUrl: string | null };
  staff: {
    id: string;
    specialization: string | null;
    bio: string | null;
    colorTag: string;
    isBookable: boolean;
    scheduleTemplate: unknown;
  } | null;
}

interface Resource {
  id: string;
  name: string;
  type: string;
  capacity: number;
}

export function StaffClient({
  staff,
  resources,
}: {
  staff: StaffMember[];
  resources: Resource[];
}) {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Мастера</h2>
        <Button>
          <Plus className="h-4 w-4 mr-2" /> Добавить мастера
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {staff.map((m) => (
          <Card key={m.id} className="border-border/50">
            <CardContent className="pt-6">
              <div className="flex items-center gap-3 mb-3">
                <div className="h-3 w-3 rounded-full shrink-0" style={{ backgroundColor: m.staff?.colorTag ?? "#D45D3D" }} />
                <Avatar className="h-10 w-10">
                  <AvatarFallback className="text-sm" style={{ backgroundColor: m.staff?.colorTag ?? "#D45D3D", color: "#fff" }}>
                    {m.user.name.charAt(0)}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <p className="text-sm font-medium">{m.user.name}</p>
                  <p className="text-xs text-muted-foreground">{m.staff?.specialization ?? "—"}</p>
                </div>
              </div>
              <p className="text-xs text-muted-foreground line-clamp-2 mb-3">{m.staff?.bio ?? ""}</p>
              <div className="flex items-center gap-2">
                <Badge variant={m.staff?.isBookable ? "default" : "secondary"} className="text-xs">
                  {m.staff?.isBookable ? "Принимает онлайн" : "Не принимает"}
                </Badge>
              </div>
            </CardContent>
          </Card>
        ))}
        {staff.length === 0 && (
          <p className="text-sm text-muted-foreground col-span-full">Нет мастеров</p>
        )}
      </div>

      <div className="flex items-center justify-between pt-4">
        <h2 className="text-lg font-semibold">Ресурсы</h2>
        <Button variant="outline" size="sm">
          <Plus className="h-4 w-4 mr-2" /> Добавить ресурс
        </Button>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {resources.map((r) => (
          <Card key={r.id} className="border-border/50">
            <CardContent className="pt-4">
              <p className="text-sm font-medium">{r.name}</p>
              <p className="text-xs text-muted-foreground capitalize">{r.type.toLowerCase()} · {r.capacity} мест</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
