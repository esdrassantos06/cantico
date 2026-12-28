"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Send } from "lucide-react";
import { toast } from "sonner";
import { createInvitationAction } from "@/app/admin/convites/actions";
import { FormField } from "@/components/ui/form-field";
import { RhfSelect } from "@/components/ui/form-select";
import { createInviteSchema, type CreateInviteInput } from "@/lib/auth/policy";

export function InviteAdminForm({
  canInviteAdmins = false,
}: { canInviteAdmins?: boolean } = {}) {
  const [justSent, setJustSent] = useState(false);
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateInviteInput>({
    mode: "onTouched",
    resolver: zodResolver(createInviteSchema),
    defaultValues: { email: "", role: "user" },
  });

  async function onSubmit(values: CreateInviteInput) {
    setJustSent(false);
    const response = await createInvitationAction(values);
    if (response?.error) {
      toast.error(response.error);
      return;
    }
    if (response?.success) {
      toast.success(response.success);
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
            <label
              htmlFor="role"
              className="text-sm font-medium text-foreground"
            >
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
          <RhfSelect
            id="role"
            control={control}
            name="role"
            ariaLabel="Papel do convidado"
            options={[
              { value: "user", label: "Membro" },
              ...(canInviteAdmins
                ? [{ value: "admin", label: "Administrador" }]
                : []),
            ]}
            error={errors.role?.message}
          />
        </div>
      </div>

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
