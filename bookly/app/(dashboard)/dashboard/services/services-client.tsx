"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, Pencil, EyeOff, Eye } from "lucide-react";

interface CategoryWithServices {
  id: string;
  name: string;
  sortOrder: number;
  services: Array<{
    id: string;
    name: string;
    durationMinutes: number;
    price: number;
    isActive: boolean;
    prepaymentType: string;
    prepaymentValue: number | null;
  }>;
}

export function ServicesClient({
  categories,
}: {
  categories: CategoryWithServices[];
}) {
  const [cats, setCats] = useState(categories);
  const [open, setOpen] = useState(false);
  const [editSvc, setEditSvc] = useState<{ id?: string; name: string; duration: string; price: string }>({
    name: "",
    duration: "30",
    price: "",
  });

  async function toggleActive(serviceId: string, isActive: boolean) {
    await fetch("/api/services/toggle", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ serviceId, isActive: !isActive }),
    });
    setCats((prev) =>
      prev.map((c) => ({
        ...c,
        services: c.services.map((s) => (s.id === serviceId ? { ...s, isActive: !isActive } : s)),
      }))
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Услуги</h2>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger>
            <div className="inline-flex items-center justify-center rounded-md bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-500 cursor-pointer">
              <Plus className="h-4 w-4 mr-2" /> Добавить услугу
            </div>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Новая услуга</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Название</Label>
                <Input value={editSvc.name} onChange={(e) => setEditSvc({ ...editSvc, name: e.target.value })} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Длительность (мин)</Label>
                  <Input type="number" value={editSvc.duration} onChange={(e) => setEditSvc({ ...editSvc, duration: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label>Цена (₽)</Label>
                  <Input type="number" value={editSvc.price} onChange={(e) => setEditSvc({ ...editSvc, price: e.target.value })} />
                </div>
              </div>
              <Button className="w-full">Сохранить</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {cats.map((cat) => (
        <Card key={cat.id} className="border-border/50">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              {cat.name}
              <Badge variant="secondary" className="text-xs">
                {cat.services.length}
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y divide-border">
              {cat.services.map((svc) => (
                <div key={svc.id} className="flex items-center justify-between px-6 py-3">
                  <div className="flex items-center gap-3">
                    <span className={`text-sm font-medium ${!svc.isActive ? "text-muted-foreground line-through" : ""}`}>
                      {svc.name}
                    </span>
                    <span className="text-xs text-muted-foreground">{svc.durationMinutes} мин</span>
                    {svc.prepaymentType !== "NONE" && (
                      <Badge variant="outline" className="text-xs">
                        Предоплата
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-semibold">{Number(svc.price).toLocaleString("ru")} ₽</span>
                    <Button variant="ghost" size="sm" onClick={() => toggleActive(svc.id, svc.isActive)}>
                      {svc.isActive ? <EyeOff className="h-4 w-4 text-muted-foreground" /> : <Eye className="h-4 w-4" />}
                    </Button>
                    <Button variant="ghost" size="sm">
                      <Pencil className="h-4 w-4 text-muted-foreground" />
                    </Button>
                  </div>
                </div>
              ))}
              {cat.services.length === 0 && (
                <div className="px-6 py-4 text-sm text-muted-foreground">Нет услуг в этой категории</div>
              )}
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
