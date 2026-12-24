"use client";

import { useActionState } from "react";
import {
  createInvitationAction,
  type InviteActionState,
} from "@/app/admin/convites/actions";

export function InviteAdminForm() {
  const initialState: InviteActionState = undefined;
  const [state, formAction, pending] = useActionState(
    createInvitationAction,
    initialState,
  );

  return (
    <form action={formAction} className="space-y-4">
      <div className="space-y-1.5">
        <label htmlFor="email" className="text-sm font-medium">
          Email do convidado
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          placeholder="pessoa@igreja.org"
          className="w-full h-11 rounded-lg border border-input bg-background px-3.5 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
      </div>

      <div className="space-y-1.5">
        <label htmlFor="role" className="text-sm font-medium">
          Papel
        </label>
        <select
          id="role"
          name="role"
          defaultValue="user"
          className="w-full h-11 rounded-lg border border-input bg-background px-3.5 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <option value="user">Membro</option>
          <option value="admin">Administrador</option>
        </select>
      </div>

      {state?.error ? (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      ) : null}
      {state?.success ? (
        <p role="status" className="text-sm text-primary">
          {state.success}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={pending}
        className="w-full sm:w-auto inline-flex items-center justify-center rounded-full bg-foreground text-background px-5 text-sm font-medium min-h-11 hover:opacity-90 transition-opacity disabled:opacity-50"
      >
        {pending ? "Enviando..." : "Enviar convite"}
      </button>
    </form>
  );
}
