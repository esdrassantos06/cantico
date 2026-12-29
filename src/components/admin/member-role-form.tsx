"use client";

import { useState, useTransition, type SubmitEvent } from "react";
import { ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { setUserRoleAction } from "@/app/admin/membros/actions";
import { SelectMenu } from "@/components/ui/select-menu";

type Role = "master" | "admin" | "leader" | "minister" | "member";

const ROLE_LABELS: Record<Role, string> = {
  master: "Admin master",
  admin: "Administrador",
  leader: "Líder",
  minister: "Ministro",
  member: "Membro",
};

const ROLE_OPTIONS: { value: Role; label: string }[] = [
  { value: "member", label: "Membro" },
  { value: "minister", label: "Ministro" },
  { value: "leader", label: "Líder" },
  { value: "admin", label: "Administrador" },
  { value: "master", label: "Admin master" },
];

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

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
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

  const options = ROLE_OPTIONS.filter(
    (option) =>
      option.value !== "master" || canAssignMaster || role === "master",
  );

  return (
    <form
      noValidate
      onSubmit={handleSubmit}
      className="flex w-full items-center gap-2 sm:w-auto"
    >
      <input type="hidden" name="role" value={selectedRole} />
      <SelectMenu
        value={selectedRole}
        onValueChange={(value) => setSelectedRole(value as Role)}
        options={options}
        ariaLabel={`${ROLE_LABELS[selectedRole]} · papel de ${memberName}`}
        disabled={pending}
        className="w-full sm:w-40"
      />
      <button
        type="submit"
        disabled={pending || selectedRole === role}
        className="btn btn-secondary btn-sm shrink-0"
      >
        <ShieldCheck className="size-3.5" aria-hidden="true" />
        {pending ? "A guardar..." : "Guardar"}
      </button>
    </form>
  );
}
