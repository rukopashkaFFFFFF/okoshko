export default function Home() {
  return (
    <div className="flex flex-col flex-1 items-center justify-center">
      <main className="flex flex-col items-center gap-8 py-32 px-8">
        <h1 className="text-5xl font-bold tracking-tight text-brand-600">
          BOOKLY
        </h1>
        <p className="text-lg text-muted-foreground max-w-md text-center">
          SaaS-платформа онлайн-записи для сферы услуг
        </p>
        <p className="text-sm text-muted-foreground">
          Проект в разработке. Следите за обновлениями.
        </p>
      </main>
    </div>
  );
}
