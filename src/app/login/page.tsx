import { LoginForm } from "@/components/auth/login-form";
import { Metadata } from "next";

export const metadata: Metadata = { title: "Entrar" };

export default function LoginPage() {
  return (
    <main className="min-h-dvh bg-background text-foreground flex flex-col">
      <div className="flex-1 flex items-center justify-center px-5 py-10">
        <div className="w-full max-w-sm space-y-8">
          <div className="space-y-2">
            <div className="flex items-center gap-2.5">
              <span
                className="size-2 rounded-full bg-primary shrink-0"
                aria-hidden="true"
              />
              <span className="font-semibold tracking-tight text-base">
                Cântico
              </span>
            </div>
            <h1 className="text-2xl font-semibold tracking-[-0.03em]">
              Entrar
            </h1>
            <p className="text-sm text-muted-foreground">
              Use o email e a senha definidos ao aceitar o seu convite.
            </p>
          </div>
          <LoginForm />
        </div>
      </div>
    </main>
  );
}
