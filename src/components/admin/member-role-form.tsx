"use client";

import { useState, useTransition, type  SubmitEvent } from "react";
import { ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { setUserRoleAction } from "@/app/admin/membros/actions";

type Role = "master" | "admin" | "leader" | "minister" | "member";

interface MemberRoleFormProps {
  userId: string;
  memberName: string;
  role: Role;
  canAssignMaster?: boolean;
}

export function MemberRoleForm({
  userId,
  memberName,
  role,
  canAssignMaster = false,
}: MemberRoleFormProps) {
  const [selectedRole, setSelectedRole] = useState<Role>(role);
  const [pending, startTransition] = useTransition();

  function handleSubmit(event:  SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    if (selectedRole === role) return;

    const nextRole = selectedRole;
    startTransition(async () => {
      const data = new FormData();
      data.set("userId", userId);
      data.set("role", nextRole);
      const result = await setUserRoleAction(data);
      if (result.error) {
        setSelectedRole(role);
        toast.error(result.error);
      } else {
        setSelectedRole(result.role ?? nextRole);
        toast.success("Papel atualizado.");
      }
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex w-full items-center gap-2 sm:w-auto"
    >
      <select
        name="role"
        value={selectedRole}
        onChange={(event) => setSelectedRole(event.target.value as Role)}
        disabled={pending}
        aria-label={`Papel de ${memberName}`}
        className="h-11 min-w-0 flex-1 rounded-lg border border-input bg-background pl-3 text-xs disabled:cursor-not-allowed disabled:opacity-50 sm:flex-none"
      >
        <option value="member">Membro</option>
        <option value="minister">Ministro</option>
        <option value="leader">Líder</option>
        <option value="admin">Administrador</option>
        {canAssignMaster || role === "master" ? (
          <option value="master">Admin master</option>
        ) : null}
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
  );
}
