import { RegisterForm } from "./register-form";

export default function RegisterPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-surface px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <h1 className="text-2xl font-bold text-brand-600">BOOKLY</h1>
          <p className="mt-1 text-sm text-muted-foreground">Создайте аккаунт для вашего бизнеса</p>
        </div>
        <RegisterForm />
      </div>
    </div>
  );
}
