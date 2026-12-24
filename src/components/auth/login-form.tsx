"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useRouter } from "next/navigation";
import { FormField, FormMessage } from "@/components/ui/form-field";
import { authClient } from "@/lib/auth/client";
import { loginSchema, type LoginInput } from "@/lib/auth/policy";

function GoogleIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-4 shrink-0"
      aria-hidden="true"
      focusable="false"
    >
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47a5.53 5.53 0 0 1-2.4 3.63v3h3.88c2.27-2.09 3.54-5.17 3.54-8.87Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.94-2.91l-3.88-3c-1.08.72-2.45 1.15-4.06 1.15-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09A11.99 11.99 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.28a7.2 7.2 0 0 1 0-4.56V6.63H1.29a11.99 11.99 0 0 0 0 10.74l3.98-3.09Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.76c1.76 0 3.34.6 4.59 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A11.99 11.99 0 0 0 1.29 6.63l3.98 3.09C6.22 6.87 8.87 4.76 12 4.76Z"
      />
    </svg>
  );
}

export function LoginForm() {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const [googlePending, setGooglePending] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    mode: "onTouched",
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  async function onSubmit(values: LoginInput) {
    setServerError(null);
    const result = await authClient.signIn.email(values);

    if (result.error) {
      setServerError(result.error.message ?? "Não foi possível entrar.");
      return;
    }

    router.replace("/");
    router.refresh();
  }

  async function handleGoogle() {
    setServerError(null);
    setGooglePending(true);
    const result = await authClient.signIn.social({
      provider: "google",
      callbackURL: "/",
    });
    if (result.error) {
      setServerError(result.error.message ?? "Não foi possível entrar com o Google.");
      setGooglePending(false);
    }
  }

  const pending = isSubmitting || googlePending;

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="space-y-4"
      >
        <FormField
          id="email"
          label="Email"
          type="email"
          autoComplete="email"
          required
          maxLength={254}
          error={errors.email?.message}
          {...register("email")}
        />

        <FormField
          id="password"
          label="Senha"
          type="password"
          autoComplete="current-password"
          required
          maxLength={128}
          error={errors.password?.message}
          {...register("password")}
        />

        <FormMessage message={serverError ?? undefined} />

        <button
          type="submit"
          disabled={pending}
          className="w-full inline-flex items-center justify-center rounded-full bg-foreground text-background px-5 text-sm font-medium min-h-11 hover:opacity-90 transition-opacity disabled:cursor-not-allowed disabled:opacity-50"
        >
          {pending ? "Entrando..." : "Entrar"}
        </button>
      </form>

      <div className="relative">
        <div className="absolute inset-0 flex items-center" aria-hidden="true">
          <div className="w-full border-t border-border" />
        </div>
        <div className="relative flex justify-center">
          <span className="bg-background px-3 text-xs text-muted-foreground">
            ou
          </span>
        </div>
      </div>

      <button
        type="button"
        onClick={handleGoogle}
        disabled={pending}
        className="w-full inline-flex items-center justify-center gap-2 rounded-full border border-border bg-background px-5 text-sm font-medium min-h-11 hover:bg-secondary transition-colors disabled:cursor-not-allowed disabled:opacity-50"
      >
        <GoogleIcon />
        Continuar com Google
      </button>

      <p className="text-xs text-muted-foreground text-center">
        O acesso é apenas por convite enviado por um administrador.
      </p>
    </div>
  );
}
