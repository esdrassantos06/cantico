"use client";

import { useState } from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import {Check, Drum, Guitar, Mic2, MicVocal, Music2, Piano} from "lucide-react";
import {
  updateInstrumentTagsAction,
  updateProfileNameAction,
} from "@/app/perfil/actions";
import { AdminLink } from "@/components/auth/admin-link";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { FormField, FormMessage } from "@/components/ui/form-field";
import { updateNameSchema, type UpdateNameInput } from "@/lib/auth/policy";
import { INSTRUMENT_TAGS } from "@/lib/events/policy";
import { cn } from "@/lib/utils";

const TAG_ICONS: Record<string, typeof Drum> = {
  Bateria: Drum,
  Baixo: Music2,
  Teclado: Piano,
  Guitarra: Guitar,
  Violão: Guitar,
  Vocal: MicVocal,
  "Backing vocal": Mic2,
};

interface ProfileClientProps {
  user: {
    name: string;
    email: string;
    role: "admin" | "user";
  };
  initialTags: string[];
  preferredSongs: {
    songId: string;
    preferredKey: string;
    title: string;
    mainArtist: string;
  }[];
  ministries: string[];
}

export function ProfileClient({
  user,
  initialTags,
  preferredSongs,
  ministries,
}: ProfileClientProps) {
  const [selectedTags, setSelectedTags] = useState<string[]>(initialTags);
  const [error, setError] = useState<string | null>(null);
  const [displayName, setDisplayName] = useState(user.name);
  const [nameResult, setNameResult] = useState<{
    error?: string;
    success?: string;
  } | null>(null);
  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useForm<UpdateNameInput>({
    mode: "onTouched",
    resolver: zodResolver(updateNameSchema),
    defaultValues: { name: user.name },
  });
  const watchedName = useWatch({ control, name: "name" });
  const trimmedName = (watchedName ?? "").trim();
  const canSaveName =
    trimmedName.length >= 2 && trimmedName !== displayName.trim();

  async function onSubmitName(values: UpdateNameInput) {
    setNameResult(null);
    const result = await updateProfileNameAction(values);
    setNameResult(result);
    if (result?.success) setDisplayName(values.name.trim());
  }

  async function toggleTag(tag: string) {
    setError(null);
    const previous = selectedTags;
    const next = previous.includes(tag)
      ? previous.filter((item) => item !== tag)
      : [...previous, tag];
    setSelectedTags(next);
    const result = await updateInstrumentTagsAction(next);
    if (result?.error) {
      setError(result.error);
      setSelectedTags(previous);
    }
  }

  return (
    <div className="space-y-8">
      <div className="pb-4 border-b border-border space-y-3">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-[-0.03em]">
            {displayName}
          </h1>
          <p className="text-sm text-muted-foreground">
            {user.email} · {user.role === "admin" ? "Administrador" : "Membro"}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <AdminLink />
          <SignOutButton />
        </div>
      </div>

      {ministries.length > 0 ? (
        <section aria-label="Ministérios" className="space-y-2">
          <h2 className="text-sm font-medium text-muted-foreground">
            Ministérios
          </h2>
          <div className="flex flex-wrap gap-2">
            {ministries.map((name) => (
              <span
                key={name}
                className="inline-flex items-center rounded-full bg-accent px-3 py-1 text-xs font-medium text-accent-foreground"
              >
                {name}
              </span>
            ))}
          </div>
        </section>
      ) : null}

      <section aria-label="Dados pessoais" className="space-y-3">
        <h2 className="text-sm font-medium text-muted-foreground">
          Dados pessoais
        </h2>
        <form
          onSubmit={handleSubmit(onSubmitName)}
          noValidate
          className="space-y-4"
        >
          <FormField
            id="profile-name"
            label="Nome"
            type="text"
            autoComplete="name"
            required
            maxLength={120}
            error={errors.name?.message}
            {...register("name")}
          />
          <FormMessage
            message={nameResult?.error ?? nameResult?.success}
            tone={nameResult?.error ? "error" : "success"}
          />
          <button
            type="submit"
            disabled={isSubmitting || !canSaveName}
            className="w-full sm:w-auto disabled:cursor-not-allowed inline-flex items-center justify-center rounded-full bg-foreground text-background px-5 text-sm font-medium min-h-11 hover:opacity-90 transition-opacity disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSubmitting ? "Salvando..." : "Salvar nome"}
          </button>
        </form>
      </section>

      <section aria-label="Instrumentos e habilidades" className="space-y-3">
        <div className="space-y-1">
          <h2 className="text-sm font-medium text-muted-foreground">
            Instrumentos e habilidades
          </h2>
          <p className="text-xs text-muted-foreground">
            Suas tags indicam preferências; a escala real e a permissão de
            ministro são definidas pelo administrador.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {INSTRUMENT_TAGS.map((tag) => {
            const Icon = TAG_ICONS[tag] ?? Music2;
            const active = selectedTags.includes(tag);
            return (
              <button
                key={tag}
                type="button"
                onClick={() => void toggleTag(tag)}
                aria-pressed={active}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-3.5 text-xs font-medium min-h-11 transition-colors",
                  active
                    ? "bg-foreground text-background"
                    : "bg-secondary text-foreground hover:opacity-80",
                )}
              >
                {active ? (
                  <Check className="size-3.5" aria-hidden="true" />
                ) : (
                  <Icon className="size-3.5" aria-hidden="true" />
                )}
                {tag}
              </button>
            );
          })}
        </div>

        {error ? (
          <p role="alert" className="text-xs text-destructive">
            {error}
          </p>
        ) : null}
      </section>

      <section aria-label="Meus tons preferidos" className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-medium text-muted-foreground">
            Meus tons preferidos
          </h2>
          <Link
            href="/repertorio"
            className="text-xs font-medium text-primary hover:underline py-2"
          >
            Abrir repertório
          </Link>
        </div>
        {preferredSongs.length === 0 ? (
          <p className="text-sm text-muted-foreground py-3">
            Nenhum tom preferido definido ainda. Escolha um tom ao expandir uma
            música no repertório.
          </p>
        ) : (
          <div className="divide-y divide-border">
            {preferredSongs.map((item) => (
              <div
                key={item.songId}
                className="flex items-center justify-between gap-3 py-3.5"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">{item.title}</p>
                  <p className="text-xs text-muted-foreground truncate mt-0.5">
                    {item.mainArtist}
                  </p>
                </div>
                <span className="rounded-full bg-secondary px-3 py-1 text-xs font-mono font-semibold tabular-nums shrink-0">
                  {item.preferredKey}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
