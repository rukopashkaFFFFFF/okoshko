"use client";

import { useRouter } from "next/navigation";
import { useOptimistic } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { ChevronDown, LogOut } from "lucide-react";
import { signOut } from "next-auth/react";
import { setActiveTenant } from "./actions";

interface Tenant {
  id: string;
  name: string;
  slug: string;
  logoUrl: string | null;
  role: string;
}

export function TenantSwitcher({
  activeTenant,
  allTenants,
}: {
  activeTenant: { name: string; slug: string; logoUrl: string | null };
  allTenants: Tenant[];
}) {
  const router = useRouter();
  const [optimisticTenant, setOptimisticTenant] = useOptimistic(activeTenant);

  async function switchTenant(slug: string) {
    const tenant = allTenants.find((t) => t.slug === slug);
    if (!tenant) return;
    setOptimisticTenant(tenant);
    await setActiveTenant(slug);
    router.refresh();
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger>
        <Button variant="ghost" className="flex items-center gap-2 px-2">
          <Avatar className="h-6 w-6">
            <AvatarFallback className="text-[10px] bg-brand-600 text-white">
              {optimisticTenant.name.charAt(0)}
            </AvatarFallback>
          </Avatar>
          <span className="text-sm font-medium">{optimisticTenant.name}</span>
          <ChevronDown className="h-3 w-3 text-muted-foreground" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-56">
        <DropdownMenuLabel>Мои компании</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {allTenants.map((t) => (
          <DropdownMenuItem
            key={t.id}
            onClick={() => switchTenant(t.slug)}
            className={t.slug === optimisticTenant.slug ? "bg-accent" : ""}
          >
            <Avatar className="h-5 w-5 mr-2">
              <AvatarFallback className="text-[10px] bg-brand-600 text-white">
                {t.name.charAt(0)}
              </AvatarFallback>
            </Avatar>
            <span className="flex-1">{t.name}</span>
            <span className="text-xs text-muted-foreground capitalize">{t.role.toLowerCase()}</span>
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => router.push("/auth/register")}>
          + Добавить компанию
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => signOut({ callbackUrl: "/auth/login" })}>
          <LogOut className="h-4 w-4 mr-2" />
          Выйти
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
