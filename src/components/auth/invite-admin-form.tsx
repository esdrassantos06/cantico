"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Send } from "lucide-react";
import {
  createInvitationAction,
  type InviteActionState,
} from "@/app/admin/convites/actions";
import { FormField, FormMessage, fieldClassName } from "@/components/ui/form-field";
import { createInviteSchema, type CreateInviteInput } from "@/lib/auth/policy";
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
      <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_200px]">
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
          <div className="flex items-baseline justify-between gap-3">
            <label htmlFor="role" className="text-sm font-medium text-foreground">
              Papel
            </label>
            {errors.role ? (
              <p
                id="role-error"
                role="alert"
                className="text-right text-[11px] leading-4 font-medium text-destructive"
              >
                {errors.role.message}
              </p>
            ) : null}
          </div>
          <select
            id="role"
            aria-invalid={errors.role ? true : undefined}
            aria-describedby={errors.role ? "role-error" : undefined}
            className={cn(fieldClassName)}
            {...register("role")}
          >
            <option value="user">Membro</option>
            <option value="admin">Administrador</option>
          </select>
        </div>
      </div>

      <FormMessage
        message={result?.error ?? result?.success}
        tone={result?.error ? "error" : "success"}
      />

      <button
        type="submit"
        disabled={isSubmitting}
        className="btn btn-primary w-full sm:w-auto"
      >
        <Send className="size-3.5" aria-hidden="true" />
        {isSubmitting ? "Enviando..." : "Enviar convite"}
      </button>
    </form>
  );
}
