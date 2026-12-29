"use client";

import { useTransition, type SubmitEvent } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  createTagAction,
  deleteTagAction,
} from "@/app/repertorio/tags-actions";
import { ColorField } from "@/components/ui/form-controls";
import { fieldClassName } from "@/components/ui/form-field";
import { cn } from "@/lib/utils";

export function TagManager({
  tags,
}: {
  tags: { id: string; name: string; color: string | null }[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function handleCreate(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = event.currentTarget;
    startTransition(async () => {
      const result = await createTagAction(new FormData(form));
      if (result.error) {
        toast.error(result.error);
        return;
      }
      form.reset();
      toast.success("Tag criada.");
      router.refresh();
    });
  }

  function handleDelete(tagId: string) {
    if (pending) return;
    startTransition(async () => {
      const data = new FormData();
      data.set("tagId", tagId);
      const result = await deleteTagAction(data);
      if (result.error) {
        toast.error(result.error);
        return;
      }
      toast.success("Tag removida.");
      router.refresh();
    });
  }

  return (
    <div className="space-y-3">
      <form
        noValidate
        onSubmit={handleCreate}
        className="flex flex-col gap-2 sm:flex-row"
      >
        <input
          name="name"
          required
          maxLength={40}
          placeholder="Nova tag (ex.: Natal, Adoração)"
          aria-label="Nome da nova tag"
          disabled={pending}
          className={cn(fieldClassName, "sm:flex-1")}
        />
        <ColorField
          name="color"
          defaultValue="#0f766e"
          aria-label="Cor da tag"
          disabled={pending}
        />
        <button
          type="submit"
          disabled={pending}
          className="btn btn-primary shrink-0"
        >
          <Plus className="size-4" aria-hidden="true" />
          {pending ? "Adicionando..." : "Adicionar tag"}
        </button>
      </form>
      {tags.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {tags.map((tag) => (
            <span
              key={tag.id}
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary px-3 py-1 text-xs font-medium"
            >
              <span
                className="size-2 rounded-full"
                style={{ backgroundColor: tag.color ?? "var(--primary)" }}
                aria-hidden="true"
              />
              {tag.name}
              <button
                type="button"
                onClick={() => handleDelete(tag.id)}
                disabled={pending}
                aria-label={`Remover tag ${tag.name}`}
                className="rounded-full p-0.5 text-muted-foreground hover:text-destructive disabled:opacity-50"
              >
                <Trash2 className="size-3" aria-hidden="true" />
              </button>
            </span>
          ))}
        </div>
      ) : (
        <p className="text-xs text-muted-foreground">Nenhuma tag criada.</p>
      )}
    </div>
  );
}
