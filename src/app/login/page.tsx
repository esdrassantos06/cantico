import { LoginForm } from "@/components/auth/login-form";
import { AuthShell } from "@/components/auth/auth-shell";
import { Metadata } from "next";
import { buildPageMetadata } from "@/lib/metadata";

export const metadata: Metadata = buildPageMetadata(
  "Entrar",
  "Entre na sua conta do Cântico com email e palavra-passe ou Google.",
);

export default function LoginPage() {
  return (
    <AuthShell>
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-[-0.03em] sm:text-3xl">
          Entrar
        </h1>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Entre com o email e a palavra-passe que definiu ao aceitar o convite.
        </p>
      </div>
      <div className="surface p-5 sm:p-6">
        <LoginForm />
      </div>
    </AuthShell>
  );
}
