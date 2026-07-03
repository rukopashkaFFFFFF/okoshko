export default function SettingsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-heading font-bold text-foreground">Настройки</h1>
      </div>
      <div className="flex gap-8">
        <nav className="hidden w-48 shrink-0 flex-col gap-1 sm:flex">
          <SidebarLink href="/dashboard/settings" label="Общие" />
          <SidebarLink href="/dashboard/settings/team" label="Команда" />
          <SidebarLink href="/dashboard/settings/notifications" label="Уведомления" />
          <SidebarLink href="/dashboard/settings/telegram" label="Telegram" />
        </nav>
        <div className="flex-1">{children}</div>
      </div>
    </div>
  );
}

function SidebarLink({ href, label }: { href: string; label: string }) {
  return (
    <a
      href={href}
      className="block rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
    >
      {label}
    </a>
  );
}
