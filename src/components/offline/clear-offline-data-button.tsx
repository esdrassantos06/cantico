"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { clearOfflineData } from "@/lib/offline/db";

export function ClearOfflineDataButton({
  className = "btn btn-outline btn-sm",
}: {
  className?: string;
}) {
  const [pending, setPending] = useState(false);

  async function handleClear() {
    if (pending) return;
    setPending(true);
    try {
      await clearOfflineData();
      toast.success("Dados offline removidos deste dispositivo.");
    } catch {
      toast.error("Não foi possível limpar os dados offline.");
    } finally {
      setPending(false);
    }
  }

  return (
    <button
      type="button"
      onClick={() => void handleClear()}
      disabled={pending}
      className={`${className} disabled:cursor-not-allowed`}
    >
      <Trash2 className="size-3.5" aria-hidden="true" />
      {pending ? "A limpar..." : "Limpar dados offline"}
    </button>
  );
}
