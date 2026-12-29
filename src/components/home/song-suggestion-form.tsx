"use client";

import { useRef, useTransition, type SubmitEvent } from "react";
import { useRouter } from "next/navigation";
import { Lightbulb, Send } from "lucide-react";
import { toast } from "sonner";
import { submitSongSuggestionAction } from "@/app/home/actions";
import { fieldClassName, textareaClassName } from "@/components/ui/form-field";
import { cn } from "@/lib/utils";

export function SongSuggestionForm() {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [pending, startTransition] = useTransition();

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = event.currentTarget;
    startTransition(async () => {
      const result = await submitSongSuggestionAction(new FormData(form));
      if (result.error) {
        toast.error(result.error);
        return;
      }
      toast.success("Sugestão enviada.");
      formRef.current?.reset();
      router.refresh();
    });
  }

  return (
    <form
      noValidate
      ref={formRef}
      onSubmit={handleSubmit}
      className="space-y-3"
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <label
            htmlFor="suggestion-title"
            className="text-xs font-medium text-muted-foreground"
          >
            Título da música
          </label>
          <input
            id="suggestion-title"
            name="title"
            required
            minLength={2}
            maxLength={160}
            disabled={pending}
            placeholder="Ex.: Grande é o Senhor"
            className={cn(fieldClassName, "text-sm")}
          />
        </div>
        <div className="space-y-1">
          <label
            htmlFor="suggestion-artist"
            className="text-xs font-medium text-muted-foreground"
          >
            Artista (opcional)
          </label>
          <input
            id="suggestion-artist"
            name="artist"
            maxLength={160}
            disabled={pending}
            placeholder="Ex.: Casa Worship"
            className={cn(fieldClassName, "text-sm")}
          />
        </div>
        <div className="space-y-1 sm:col-span-2">
          <label
            htmlFor="suggestion-link"
            className="text-xs font-medium text-muted-foreground"
          >
            Link YouTube ou Spotify (opcional)
          </label>
          <input
            id="suggestion-link"
            name="link"
            type="url"
            maxLength={2048}
            disabled={pending}
            placeholder="https://..."
            className={cn(fieldClassName, "text-sm")}
          />
        </div>
        <div className="space-y-1 sm:col-span-2">
          <label
            htmlFor="suggestion-note"
            className="text-xs font-medium text-muted-foreground"
          >
            Nota (opcional)
          </label>
          <textarea
            id="suggestion-note"
            name="note"
            rows={2}
            maxLength={300}
            disabled={pending}
            placeholder="Ex.: Usada num culto de jovens."
            className={textareaClassName}
          />
        </div>
      </div>
      <button
        type="submit"
        disabled={pending}
        className="btn btn-secondary btn-sm"
      >
        {pending ? (
          "A enviar..."
        ) : (
          <>
            <Send className="size-3.5" aria-hidden="true" />
            Sugerir música
          </>
        )}
      </button>
      <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
        <Lightbulb className="size-3.5" aria-hidden="true" />A sugestão fica
        visível para a equipa. Líderes e admins podem depois adicioná-la ao
        repertório.
      </p>
    </form>
  );
}
