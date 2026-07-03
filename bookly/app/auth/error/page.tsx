export default function AuthErrorPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-surface px-4">
      <div className="text-center">
        <h1 className="text-2xl font-bold text-foreground">Ошибка авторизации</h1>
        <p className="mt-2 text-muted-foreground">Попробуйте войти снова.</p>
        <a href="/auth/login" className="mt-4 inline-block text-brand-600 hover:text-brand-500">
          На страницу входа
        </a>
      </div>
    </div>
  );
}
