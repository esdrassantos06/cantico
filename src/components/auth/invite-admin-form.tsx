"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import {
  createInvitationAction,
  type InviteActionState,
} from "@/app/admin/convites/actions";
import { FormField, FormMessage, fieldClassName } from "@/components/ui/form-field";
import {
  createInviteSchema,
  type CreateInviteInput,
} from "@/lib/auth/policy";
import { cn } from "@/lib/utils";

export function InviteAdminForm() {
  const [result, setResult] = useState<InviteActionState | null>(null);
  const [justSent, setJustSent] = useState(false);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateInviteInput>({
    mode: "onTouched",
    resolver: zodResolver(createInviteSchema),
    defaultValues: { email: "", role: "user" },
  });

  async function onSubmit(values: CreateInviteInput) {
    setResult(null);
    setJustSent(false);
    const response = await createInvitationAction(values);
    setResult(response);
    if (response?.success) {
      setJustSent(true);
      reset();
    }
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      onInput={() => {
        if (justSent) setJustSent(false);
      }}
      noValidate
      className="space-y-4"
    >
      <FormField
        id="email"
        label="Email do convidado"
        type="email"
        required
        maxLength={254}
        placeholder="pessoa@igreja.org"
        suppressInvalid={justSent}
        error={errors.email?.message}
        {...register("email")}
      />

      <div className="space-y-1.5">
        <label htmlFor="role" className="text-sm font-medium">
          Papel
        </label>
        <select
          id="role"
          className={cn(fieldClassName)}
          {...register("role")}
        >
          <option value="user">Membro</option>
          <option value="admin">Administrador</option>
        </select>
        <p
          role={errors.role ? "alert" : undefined}
          className="min-h-5 text-xs text-destructive"
        >
          {errors.role?.message ?? "\u00a0"}
        </p>
      </div>

      <FormMessage
        message={result?.error ?? result?.success}
        tone={result?.error ? "error" : "success"}
      />

      <button
        type="submit"
        disabled={isSubmitting}
        className="w-full sm:w-auto inline-flex items-center justify-center rounded-full bg-foreground text-background px-5 text-sm font-medium min-h-11 hover:opacity-90 transition-opacity disabled:opacity-50"
      >
        {isSubmitting ? "Enviando..." : "Enviar convite"}
      </button>
    </form>
  );
}
