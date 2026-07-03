import { getActiveTenant, type TenantContext } from "@/lib/auth-helpers";
import { TenantSwitcher } from "@/components/shared/tenant-switcher";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const tenant = (await getActiveTenant()) as TenantContext | null;

  return (
    <div className="flex min-h-screen bg-surface">
      <aside className="hidden w-56 flex-col border-r border-border bg-surface-elevated lg:flex">
        <div className="flex h-14 items-center border-b border-border px-4">
          <TenantSwitcher
            activeTenant={tenant ?? { name: "", slug: "", logoUrl: null }}
            allTenants={tenant?.allTenants ?? []}
          />
        </div>
        <nav className="flex-1 space-y-1 p-3">
          <SidebarLink href="/dashboard" label="Дашборд" />
          <SidebarLink href="/dashboard/calendar" label="Календарь" />
          <SidebarLink href="/dashboard/services" label="Услуги" />
          <SidebarLink href="/dashboard/staff" label="Мастера" />
          <SidebarLink href="/dashboard/clients" label="Клиенты" />
          <SidebarLink href="/dashboard/analytics" label="Аналитика" />
          <SidebarLink href="/dashboard/finance" label="Финансы" />
          <SidebarLink href="/dashboard/settings" label="Настройки" />
        </nav>
      </aside>
      <main className="flex-1 overflow-auto">
        <div className="mx-auto max-w-7xl px-6 py-6">{children}</div>
      </main>
    </div>
  );
}

function SidebarLink({ href, label }: { href: string; label: string }) {
  return (
    <a
      href={href}
      className="flex items-center rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
    >
      {label}
    </a>
  );
}
