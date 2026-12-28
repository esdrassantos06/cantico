"use client";

import { useState } from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { registerViaInviteLinkAction } from "@/app/convite/link/[token]/actions";
import { FormField } from "@/components/ui/form-field";
import {
  acceptInviteLinkSchema,
  type AcceptInviteLinkInput,
} from "@/lib/auth/policy";

export function InviteLinkRegisterForm({ token }: { token: string }) {
  const [done, setDone] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<AcceptInviteLinkInput>({
    mode: "onTouched",
    resolver: zodResolver(acceptInviteLinkSchema),
    defaultValues: { token, name: "", email: "", password: "" },
  });

  async function onSubmit(values: AcceptInviteLinkInput) {
    const response = await registerViaInviteLinkAction(values);
    if (response?.error) {
      toast.error(response.error);
      return;
    }
    setDone(true);
  }

  if (done) {
    return (
      <div className="space-y-4 text-center">
        <span className="mx-auto inline-flex size-12 items-center justify-center rounded-full bg-accent text-accent-foreground">
          <CheckCircle2 className="size-6" aria-hidden="true" />
        </span>
        <div className="space-y-1">
          <h2 className="text-lg font-semibold">Pedido enviado</h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            A sua conta fica pendente até um administrador aprovar o registo.
            Receberá acesso assim que for aprovado; depois entre normalmente
            com o email e a palavra-passe definidos.
          </p>
        </div>
        <Link href="/login" className="btn btn-secondary w-full sm:w-auto">
          Ir para o login
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
      <input type="hidden" {...register("token")} />
      <FormField
        id="link-name"
        label="Nome"
        autoComplete="name"
        required
        minLength={2}
        maxLength={120}
        error={errors.name?.message}
        {...register("name")}
      />
      <FormField
        id="link-email"
        label="Email"
        type="email"
        autoComplete="email"
        required
        maxLength={254}
        error={errors.email?.message}
        {...register("email")}
      />
      <FormField
        id="link-password"
        label="Palavra-passe"
        type="password"
        autoComplete="new-password"
        required
        minLength={8}
        maxLength={128}
        hint="Mínimo de 8 caracteres."
        error={errors.password?.message}
        {...register("password")}
      />
      <button
        type="submit"
        disabled={isSubmitting}
        className="btn btn-primary w-full"
      >
        {isSubmitting ? "A enviar pedido..." : "Pedir acesso"}
      </button>
      <p className="text-xs leading-relaxed text-muted-foreground">
        O registo pelo link cria uma conta pendente. Só entra na organização
        depois de um administrador confirmar.
      </p>
    </form>
  );
}
