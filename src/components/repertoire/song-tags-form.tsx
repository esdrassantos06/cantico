"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Tag, X } from "lucide-react";
import { toast } from "sonner";
import { setSongTagsAction } from "@/app/repertorio/tags-actions";

export function SongTagsForm({
  songId,
  tags,
  initialTagIds,
}: {
  songId: string;
  tags: { id: string; name: string; color: string | null }[];
  initialTagIds: string[];
}) {
  const router = useRouter();
  const [selected, setSelected] = useState(initialTagIds);
  const [pending, startTransition] = useTransition();

  function handleChange(tagId: string) {
    const next = selected.includes(tagId)
      ? selected.filter((id) => id !== tagId)
      : [...selected, tagId];
    setSelected(next);
    startTransition(async () => {
      const result = await setSongTagsAction({ songId, tagIds: next });
      if (result.error) {
        toast.error(result.error);
        setSelected(selected);
        return;
      }
      toast.success("Tags atualizadas.", { duration: 1500 });
      router.refresh();
    });
  }

  if (tags.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Nenhuma tag criada ainda. Crie tags em Configurações.
      </p>
    );
  }

  return (
    <div className="flex flex-wrap gap-2">
      {tags.map((tag) => {
        const active = selected.includes(tag.id);
        return (
          <button
            key={tag.id}
            type="button"
            onClick={() => handleChange(tag.id)}
            disabled={pending}
            aria-pressed={active}
            className="inline-flex min-h-10 items-center gap-2 rounded-full border border-border px-3.5 text-xs font-medium transition-colors enabled:hover:bg-secondary disabled:cursor-wait disabled:opacity-60 data-[active=true]:border-primary/40 data-[active=true]:bg-accent data-[active=true]:text-accent-foreground"
            data-active={active}
          >
            <span
              className="size-2 rounded-full"
              style={{ backgroundColor: tag.color ?? "var(--primary)" }}
              aria-hidden="true"
            />
            {tag.name}
            {active ? (
              <X className="size-3" aria-hidden="true" />
            ) : (
              <Tag className="size-3 opacity-50" aria-hidden="true" />
            )}
          </button>
        );
      })}
    </div>
  );
}
