"use client";

import { useState } from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { FormField, FormMessage } from "@/components/ui/form-field";
import { authClient } from "@/lib/auth/client";
import {
  resetPasswordSchema,
  type ResetPasswordInput,
} from "@/lib/auth/policy";

interface ResetPasswordFormProps {
  token: string;
}

export function ResetPasswordForm({ token }: ResetPasswordFormProps) {
  const [done, setDone] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordInput>({
    mode: "onTouched",
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { token, newPassword: "", confirmPassword: "" },
  });

  async function onSubmit(values: ResetPasswordInput) {
    const result = await authClient.resetPassword({
      token: values.token,
      newPassword: values.newPassword,
    });

    if (result.error) {
      const message = result.error.message ?? "";
      toast.error(
        /token|invalid|expired/i.test(message)
          ? "Link inválido ou expirado. Peça um novo email a um administrador."
          : "Não foi possível redefinir a palavra-passe. Tente novamente.",
      );
      return;
    }

    toast.success(
      "Palavra-passe redefinida. Já pode entrar com a nova palavra-passe.",
    );
    setDone(true);
  }

  if (done) {
    return (
      <div className="space-y-4">
        <FormMessage
          tone="success"
          message="Palavra-passe redefinida. Já pode entrar com a nova palavra-passe."
        />
        <Link href="/login" prefetch className="btn btn-primary w-full">
          Ir para o login
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
      <input type="hidden" {...register("token")} />

      <FormField
        id="newPassword"
        label="Nova palavra-passe"
        type="password"
        autoComplete="new-password"
        required
        minLength={8}
        maxLength={128}
        hint="Mínimo de 8 caracteres."
        error={errors.newPassword?.message}
        {...register("newPassword")}
      />

      <FormField
        id="confirmPassword"
        label="Confirmar palavra-passe"
        type="password"
        autoComplete="new-password"
        required
        maxLength={128}
        error={errors.confirmPassword?.message}
        {...register("confirmPassword")}
      />

      <button
        type="submit"
        disabled={isSubmitting}
        className="btn btn-primary w-full"
      >
        {isSubmitting ? "A redefinir..." : "Redefinir palavra-passe"}
      </button>
    </form>
  );
}
