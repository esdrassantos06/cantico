"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import {
  acceptInviteAction,
  type AcceptInviteState,
} from "@/app/convite/[token]/actions";
import { FormField, FormMessage } from "@/components/ui/form-field";
import {
  acceptInviteSchema,
  type AcceptInviteInput,
} from "@/lib/auth/policy";

interface InviteAcceptFormProps {
  token: string;
  email: string;
}

export function InviteAcceptForm({ token, email }: InviteAcceptFormProps) {
  const [result, setResult] = useState<AcceptInviteState | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<AcceptInviteInput>({
    mode: "onTouched",
    resolver: zodResolver(acceptInviteSchema),
    defaultValues: { token, name: "", password: "" },
  });

  async function onSubmit(values: AcceptInviteInput) {
    setResult(null);
    const response = await acceptInviteAction(values);
    if (response?.error) setResult(response);
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      className="space-y-4"
    >
      <input type="hidden" {...register("token")} />

      <div className="space-y-1.5">
        <p className="text-sm font-medium">Email</p>
        <p className="text-sm text-muted-foreground font-mono break-all">
          {email}
        </p>
      </div>

      <FormField
        id="name"
        label="Nome"
        type="text"
        autoComplete="name"
        required
        minLength={2}
        maxLength={120}
        error={errors.name?.message}
        {...register("name")}
      />

      <FormField
        id="password"
        label="Senha"
        type="password"
        autoComplete="new-password"
        required
        minLength={8}
        maxLength={128}
        hint="Mínimo de 8 caracteres."
        error={errors.password?.message}
        {...register("password")}
      />

      <FormMessage message={result?.error} />

      <button
        type="submit"
        disabled={isSubmitting}
        className="w-full inline-flex items-center justify-center rounded-full bg-foreground text-background px-5 text-sm font-medium min-h-11 hover:opacity-90 transition-opacity disabled:cursor-not-allowed disabled:opacity-50"
      >
        {isSubmitting ? "Criando conta..." : "Aceitar convite"}
      </button>
    </form>
  );
}
