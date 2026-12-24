import { LoginForm } from "@/components/auth/login-form";
import { AuthShell } from "@/components/auth/auth-shell";
import { Metadata } from "next";

export const metadata: Metadata = { title: "Entrar" };

export default function LoginPage() {
  return (
    <AuthShell>
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-[-0.03em] sm:text-3xl">
          Entrar
        </h1>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Use o email e a senha definidos ao aceitar o seu convite.
        </p>
      </div>
      <div className="surface p-5 sm:p-6">
        <LoginForm />
      </div>
    </AuthShell>
  );
}
