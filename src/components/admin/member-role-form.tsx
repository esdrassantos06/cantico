"use client";

import { useState, useTransition, type FormEvent } from "react";
import { ShieldCheck } from "lucide-react";
import { setUserRoleAction } from "@/app/admin/membros/actions";
import { FormMessage } from "@/components/ui/form-field";

type Role = "admin" | "user";

interface MemberRoleFormProps {
  userId: string;
  memberName: string;
  role: Role;
}

export function MemberRoleForm({
  userId,
  memberName,
  role,
}: MemberRoleFormProps) {
  const [selectedRole, setSelectedRole] = useState<Role>(role);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    if (selectedRole === role) {
      setError(null);
      return;
    }

    const nextRole = selectedRole;
    setError(null);
    startTransition(async () => {
      const data = new FormData();
      data.set("userId", userId);
      data.set("role", nextRole);
      const result = await setUserRoleAction(data);
      if (result.error) {
        setSelectedRole(role);
        setError(result.error);
      } else {
        setSelectedRole(result.role ?? nextRole);
      }
    });
  }

  return (
    <div className="w-full space-y-1.5 sm:w-auto">
      <form
        onSubmit={handleSubmit}
        className="flex w-full items-center gap-2 sm:w-auto"
      >
        <select
          name="role"
          value={selectedRole}
          onChange={(event) => {
            setSelectedRole(event.target.value as Role);
            setError(null);
          }}
          disabled={pending}
          aria-label={`Papel de ${memberName}`}
          className="h-11 min-w-0 flex-1 rounded-lg border border-input bg-background pl-3 text-xs disabled:cursor-not-allowed disabled:opacity-50 sm:flex-none"
        >
          <option value="user">Membro</option>
          <option value="admin">Administrador</option>
        </select>
        <button
          type="submit"
          disabled={pending || selectedRole === role}
          className="btn btn-secondary btn-sm"
        >
          <ShieldCheck className="size-3.5" aria-hidden="true" />
          {pending ? "Salvando..." : "Guardar"}
        </button>
      </form>
      <FormMessage message={error ?? undefined} />
    </div>
  );
}
