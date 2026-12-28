"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { acceptInviteAction } from "@/app/convite/[token]/actions";
import { FormField } from "@/components/ui/form-field";
import {
  acceptInviteSchema,
  type AcceptInviteInput,
} from "@/lib/auth/policy";

interface InviteAcceptFormProps {
  token: string;
  email: string;
}

export function InviteAcceptForm({ token, email }: InviteAcceptFormProps) {
  const router = useRouter();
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
    const response = await acceptInviteAction(values);
    if (response?.error) {
      toast.error(response.error);
      return;
    }
    if (response?.success) {
      toast.success(response.success);
      router.replace("/");
      router.refresh();
    }
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      className="space-y-5"
    >
      <input type="hidden" {...register("token")} />

      <div className="rounded-lg bg-secondary/70 px-3.5 py-3">
        <p className="text-[11px] font-semibold tracking-[0.06em] text-muted-foreground uppercase">
          Email
        </p>
        <p className="mt-1 text-sm font-medium break-all">{email}</p>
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
        {isSubmitting ? "Criando conta..." : "Aceitar convite"}
      </button>
    </form>
  );
}
