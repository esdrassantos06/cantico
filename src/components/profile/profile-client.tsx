"use client";

import { useState } from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import {
  Check,
  Drum,
  Guitar,
  KeyRound,
  Mic2,
  MicVocal,
  Music2,
  Piano,
  SlidersHorizontal,
  Tags,
  UserRound,
} from "lucide-react";
import {
  updateInstrumentTagsAction,
  updateProfileNameAction,
} from "@/app/perfil/actions";
import { AdminLink } from "@/components/auth/admin-link";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { FormField, FormMessage } from "@/components/ui/form-field";
import { PageHeader } from "@/components/ui/page-header";
import { updateNameSchema, type UpdateNameInput } from "@/lib/auth/policy";
import { INSTRUMENT_TAGS } from "@/lib/events/policy";
import { cn } from "@/lib/utils";
import { SongBpmBadge } from "@/components/ui/song-bpm-badge";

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
    bpm: number | null;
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
    <div className="stagger-enter space-y-8">
      <PageHeader
        title={displayName}
        description={`${user.email} · ${user.role === "admin" ? "Administrador" : "Membro"}`}
        badge={
          ministries.length > 0 ? (
            <span className="chip bg-accent text-accent-foreground">
              {ministries.length === 1
                ? ministries[0]
                : `${ministries.length} ministérios`}
            </span>
          ) : undefined
        }
        actions={
          <>
            <AdminLink />
            <SignOutButton />
          </>
        }
      />

      {ministries.length > 0 ? (
        <section aria-label="Ministérios" className="space-y-2">
          <h2 className="meta-label">Ministérios</h2>
          <div className="flex flex-wrap gap-2">
            {ministries.map((name) => (
              <span
                key={name}
                className="inline-flex min-h-8 items-center rounded-full bg-accent px-3 text-xs font-medium text-accent-foreground"
              >
                {name}
              </span>
            ))}
          </div>
        </section>
      ) : null}

      <section aria-label="Dados pessoais" className="surface space-y-4 p-5 sm:p-6">
        <div className="space-y-1">
          <h2 className="section-title flex items-center gap-2">
            <UserRound className="size-4 text-primary" aria-hidden="true" />
            Dados pessoais
          </h2>
          <p className="text-xs leading-relaxed text-muted-foreground">
            O nome é apresentado nas escalas, atribuições e notificações.
          </p>
        </div>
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
            className="btn btn-primary w-full disabled:cursor-not-allowed sm:w-auto"
          >
            {isSubmitting ? "Salvando..." : "Salvar nome"}
          </button>
        </form>
      </section>

      <section
        aria-label="Instrumentos e habilidades"
        className="surface space-y-4 p-5 sm:p-6"
      >
        <div className="space-y-1">
          <h2 className="section-title flex items-center gap-2">
            <SlidersHorizontal className="size-4 text-primary" aria-hidden="true" />
            Instrumentos e habilidades
          </h2>
          <p className="text-xs leading-relaxed text-muted-foreground">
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
                  "inline-flex min-h-11 items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium transition-colors",
                  active
                    ? "border-foreground bg-foreground text-background"
                    : "border-border bg-secondary text-foreground hover:border-input hover:bg-secondary/70",
                )}
              >
                {active ? (
                  <Check className="size-3.5" aria-hidden="true" />
                ) : (
                  <Icon className="size-3.5 text-muted-foreground" aria-hidden="true" />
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

      <section
        aria-label="Meus tons preferidos"
        className="surface space-y-4 p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="section-title flex items-center gap-2">
            <KeyRound className="size-4 text-primary" aria-hidden="true" />
            Meus tons preferidos
          </h2>
          <Link href="/repertorio" className="btn btn-secondary btn-sm">
            <Tags className="size-3.5" aria-hidden="true" />
            Abrir repertório
          </Link>
        </div>
        {preferredSongs.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border bg-background/60 px-4 py-5 text-center text-sm text-muted-foreground">
            Nenhum tom preferido definido ainda. Escolha um tom ao expandir uma
            música no repertório.
          </p>
        ) : (
          <div className="divide-y divide-border">
            {preferredSongs.map((item) => (
              <div
                key={item.songId}
                className="flex items-center justify-between gap-3 py-3.5 first:pt-0 last:pb-0"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{item.title}</p>
                  <p className="mt-0.5 truncate text-xs text-muted-foreground">
                    {item.mainArtist}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <span className="inline-flex items-center justify-center rounded-full bg-accent px-3 py-1 font-mono text-xs font-semibold text-accent-foreground tabular-nums">
                    {item.preferredKey}
                  </span>
                  <SongBpmBadge bpm={item.bpm} />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
