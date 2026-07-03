"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

interface Member {
  id: string;
  role: string;
  isActive: boolean;
  user: {
    id: string;
    name: string;
    email: string;
    phone: string | null;
    avatarUrl: string | null;
  };
  staff: {
    id: string;
    specialization: string | null;
    isBookable: boolean;
  } | null;
}

export default function TeamPage() {
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    loadMembers();
  }, []);

  const [inviteData, setInviteData] = useState<{
    email: string;
    name: string;
    role: "ADMIN" | "MANAGER" | "STAFF";
  }>({
    email: "",
    name: "",
    role: "STAFF",
  });

  async function loadMembers() {
    try {
      const res = await fetch("/api/team/members");
      const data = await res.json();
      setMembers(data.members ?? []);
    } catch {
      // handle error
    } finally {
      setLoading(false);
    }
  }

  async function handleInvite(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError("");

    try {
      const res = await fetch("/api/team/invite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(inviteData),
      });
      const data = await res.json();

      if (data.error) {
        setError(data.error);
        return;
      }

      setOpen(false);
      setInviteData({ email: "", name: "", role: "STAFF" });
      loadMembers();
    } catch {
      setError("Ошибка при отправке приглашения");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRemove(membershipId: string) {
    await fetch(`/api/team/members`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ membershipId }),
    });
    loadMembers();
  }

  const roleBadge = (role: string) => {
    const map: Record<string, string> = {
      OWNER: "bg-brand-600 text-white",
      ADMIN: "bg-blue-100 text-blue-800",
      MANAGER: "bg-amber-100 text-amber-800",
      STAFF: "bg-muted text-muted-foreground",
    };
    return map[role] ?? "bg-muted text-muted-foreground";
  };

  const roleLabel = (role: string) => {
    const map: Record<string, string> = {
      OWNER: "Владелец",
      ADMIN: "Админ",
      MANAGER: "Менеджер",
      STAFF: "Мастер",
    };
    return map[role] ?? role;
  };

  if (loading) {
    return <p className="text-sm text-muted-foreground">Загрузка...</p>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold">Команда</h2>
          <p className="text-sm text-muted-foreground">
            {members.length} из 50 сотрудников
          </p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger>
            <Button>Пригласить</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Пригласить сотрудника</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleInvite} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="invite-name">Имя</Label>
                <Input
                  id="invite-name"
                  value={inviteData.name}
                  onChange={(e) => setInviteData({ ...inviteData, name: e.target.value })}
                  placeholder="Иван Петров"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="invite-email">Email</Label>
                <Input
                  id="invite-email"
                  type="email"
                  value={inviteData.email}
                  onChange={(e) => setInviteData({ ...inviteData, email: e.target.value })}
                  placeholder="ivan@example.com"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="invite-role">Роль</Label>
                <Select
                  value={inviteData.role}
                  onValueChange={(v) => setInviteData({ ...inviteData, role: v as "ADMIN" | "MANAGER" | "STAFF" })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ADMIN">Администратор</SelectItem>
                    <SelectItem value="MANAGER">Менеджер</SelectItem>
                    <SelectItem value="STAFF">Мастер</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {members.length >= 50 && (
                <p className="text-sm text-destructive">
                  Достигнут лимит сотрудников (50). Обновите тариф для расширения.
                </p>
              )}
              {error && <p className="text-sm text-destructive">{error}</p>}
              <Button type="submit" className="w-full" disabled={submitting || members.length >= 50}>
                {submitting ? "Отправка..." : "Пригласить"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card className="border-border/50">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Сотрудник</TableHead>
                <TableHead>Роль</TableHead>
                <TableHead>Статус</TableHead>
                <TableHead className="w-20"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {members.map((m) => (
                <TableRow key={m.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar className="h-8 w-8">
                        <AvatarFallback className="text-xs bg-brand-100 text-brand-700">
                          {m.user.name.charAt(0)}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="text-sm font-medium">{m.user.name}</p>
                        <p className="text-xs text-muted-foreground">{m.user.email}</p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge className={roleBadge(m.role)} variant="secondary">
                      {roleLabel(m.role)}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {m.staff ? (
                      <span className="text-xs text-muted-foreground">{m.staff.specialization ?? "—"}</span>
                    ) : (
                      <span className="text-xs text-muted-foreground">—</span>
                    )}
                  </TableCell>
                  <TableCell>
                    {m.role !== "OWNER" && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-destructive hover:text-destructive"
                        onClick={() => handleRemove(m.id)}
                      >
                        Удалить
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
              {members.length === 0 && (
                <TableRow>
                  <TableCell colSpan={4} className="text-center text-sm text-muted-foreground py-8">
                    Нет сотрудников. Пригласите первого.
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
