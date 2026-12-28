"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Megaphone, Save } from "lucide-react";
import { toast } from "sonner";
import { updateHomeNoticeAction } from "@/app/home/actions";

export function HomeNoticeForm({ initialNotice }: { initialNotice: string | null }) {
  const router = useRouter();
  const [notice, setNotice] = useState(initialNotice ?? "");
  const [pending, startTransition] = useTransition();

  function save(value: string) {
    if (pending) return;
    startTransition(async () => {
      const result = await updateHomeNoticeAction({ notice: value });
      if (result.error) {
        toast.error(result.error);
        return;
      }
      toast.success(value.trim() ? "Aviso atualizado." : "Aviso removido.");
      router.refresh();
    });
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        save(notice);
      }}
      className="space-y-3"
    >
      <label htmlFor="home-notice" className="text-xs font-medium text-muted-foreground">
        Aviso para a página inicial
      </label>
      <textarea
        id="home-notice"
        value={notice}
        onChange={(event) => setNotice(event.target.value)}
        maxLength={500}
        rows={2}
        disabled={pending}
        placeholder="Ex.: Ensaio geral na quinta-feira às 20h."
        className="w-full rounded-xl border border-input bg-background px-3.5 py-2.5 text-sm placeholder:text-muted-foreground focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 disabled:opacity-50"
      />
      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={pending} className="btn btn-primary btn-sm">
          <Save className="size-3.5" aria-hidden="true" />
          {pending ? "A guardar..." : "Guardar aviso"}
        </button>
        {notice.trim() ? (
          <button
            type="button"
            disabled={pending}
            onClick={() => {
              setNotice("");
              save("");
            }}
            className="btn btn-outline btn-sm"
          >
            Remover aviso
          </button>
        ) : null}
      </div>
      <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
        <Megaphone className="size-3.5" aria-hidden="true" />
        Visível para todos os membros desta organização.
      </p>
    </form>
  );
}
