"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import {
  Check,
  Download,
  Drum,
  Guitar,
  KeyRound,
  Mic2,
  MicVocal,
  Music2,
  Pencil,
  Piano,
  SlidersHorizontal,
  Tags,
  UserRound,
} from "lucide-react";
import {
  exportPersonalDataAction,
  updateInstrumentTagsAction,
  updateProfileBioAction,
  updateProfileNameAction,
} from "@/app/perfil/actions";
import { AdminLink } from "@/components/auth/admin-link";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { FormField, textareaClassName } from "@/components/ui/form-field";
import { PageHeader } from "@/components/ui/page-header";
import { updateNameSchema, type UpdateNameInput } from "@/lib/auth/policy";
import { INSTRUMENT_TAGS } from "@/lib/events/policy";
import { cn } from "@/lib/utils";
import { ClearOfflineDataButton } from "@/components/offline/clear-offline-data-button";
import { ThemeSchemeSettings } from "@/components/profile/theme-scheme-settings";
import { SongBpmBadge } from "@/components/ui/song-bpm-badge";
import { AvatarMorphFlight } from "@/components/avatar/avatar-morph-flight";
import { MusicianAvatar } from "@/components/avatar/musician-avatar";
import { describeAvatar, type AvatarConfig } from "@/lib/avatar/config";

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
    role: "master" | "admin" | "leader" | "minister" | "member";
  };
  initialBio: string | null;
  initialTags: string[];
  preferredSongs: {
    songId: string;
    preferredKey: string;
    title: string;
    mainArtist: string;
    bpm: number | null;
  }[];
  ministries: string[];
  avatarConfig: AvatarConfig;
}

export function ProfileClient({
  user,
  initialBio,
  initialTags,
  preferredSongs,
  ministries,
  avatarConfig,
}: ProfileClientProps) {
  const [selectedTags, setSelectedTags] = useState<string[]>(initialTags);
  const [displayName, setDisplayName] = useState(user.name);
  const [nameSaved, setNameSaved] = useState(false);
  const [bio, setBio] = useState(initialBio ?? "");
  const [savedBio, setSavedBio] = useState(initialBio ?? "");
  const [bioSaving, setBioSaving] = useState(false);
  const [bioSaved, setBioSaved] = useState(false);
  const [exporting, setExporting] = useState(false);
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
    const previousName = displayName;
    const nextName = values.name.trim();
    setNameSaved(false);
    setDisplayName(nextName);
    const result = await updateProfileNameAction(values);
    if (result?.error) {
      setDisplayName(previousName);
      toast.error(result.error);
      return;
    }
    setNameSaved(true);
    toast.success(result?.success ?? "Nome atualizado.");
  }

  const trimmedBio = bio.trim();
  const canSaveBio = trimmedBio !== savedBio.trim();

  async function handleSubmitBio(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (bioSaving || !canSaveBio) return;
    setBioSaving(true);
    setBioSaved(false);
    try {
      const result = await updateProfileBioAction({ bio: trimmedBio });
      if (result.error) {
        toast.error(result.error);
        return;
      }
      const saved = result.bio ?? null;
      setBio(saved ?? "");
      setSavedBio(saved ?? "");
      setBioSaved(true);
      toast.success(result.success ?? "Descrição atualizada.");
    } catch {
      toast.error("Não foi possível guardar a descrição. Tente novamente.");
    } finally {
      setBioSaving(false);
    }
  }

  async function handleExportData() {
    setExporting(true);
    try {
      const result = await exportPersonalDataAction();
      if ("error" in result) {
        toast.error(result.error);
        return;
      }
      const blob = new Blob([JSON.stringify(result.data, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = result.filename;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      toast.success("Dados pessoais exportados.");
    } catch {
      toast.error("Não foi possível exportar os dados pessoais.");
    } finally {
      setExporting(false);
    }
  }

  async function toggleTag(tag: string) {
    const previous = selectedTags;
    const next = previous.includes(tag)
      ? previous.filter((item) => item !== tag)
      : [...previous, tag];
    setSelectedTags(next);
    const result = await updateInstrumentTagsAction(next);
    if (result?.error) {
      toast.error(result.error);
      setSelectedTags(previous);
      return;
    }
    toast.success("Instrumentos atualizados.", { duration: 1500 });
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-8"
    >
      <AvatarMorphFlight
        config={avatarConfig}
        label={`Avatar de ${displayName}`}
        targetSelector='[data-avatar-profile-target="true"]'
      />
      <PageHeader
        title={displayName}
        description={`${user.email} · ${
          user.role === "master"
            ? "Admin master"
            : user.role === "admin"
              ? "Administrador"
              : user.role === "leader"
                ? "Líder"
                : user.role === "minister"
                  ? "Ministro"
                  : "Membro"
        }`}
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

      <nav
        aria-label="Secções do perfil"
        className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1"
      >
        {[
          { id: "avatar", label: "Avatar" },
          { id: "dados", label: "Dados" },
          { id: "instrumentos", label: "Instrumentos" },
          { id: "tons", label: "Tons" },
          { id: "tema", label: "Tema" },
          { id: "privacidade", label: "Privacidade" },
        ].map((item) => (
          <a
            key={item.id}
            href={`#${item.id}`}
            className="inline-flex min-h-11 shrink-0 items-center rounded-full border border-border bg-card px-3.5 text-xs font-medium text-foreground transition-colors hover:bg-secondary"
          >
            {item.label}
          </a>
        ))}
      </nav>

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

      <section
        id="avatar"
        aria-label="O meu avatar"
        className="surface scroll-mt-24 p-5 sm:p-6"
      >
        <div className="flex flex-col items-center gap-5 text-center sm:flex-row sm:text-left">
          <div className="shrink-0" data-avatar-profile-target="true">
            <MusicianAvatar
              config={avatarConfig}
              size={132}
              label={`Avatar de ${displayName}`}
              className="h-auto w-[132px]"
            />
          </div>
          <div className="min-w-0 flex-1 space-y-2.5">
            <p className="meta-label flex items-center justify-center gap-1.5 sm:justify-start">
              <span
                className="size-1.5 rounded-full bg-primary"
                aria-hidden="true"
              />
              O teu avatar
            </p>
            <h2 className="section-title">Músico do ministério</h2>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Aparece no menu, na página inicial e no perfil visível aos membros
              do teu ministério.
            </p>
            <div className="flex flex-wrap justify-center gap-1.5 sm:justify-start">
              {describeAvatar(avatarConfig)
                .slice(0, 4)
                .map((label) => (
                  <span key={label} className="chip bg-secondary">
                    {label}
                  </span>
                ))}
            </div>
            <div className="pt-1">
              <Link
                href="/perfil/avatar"
                prefetch
                className="btn btn-brand btn-sm"
              >
                <Pencil className="size-3.5" aria-hidden="true" />
                Modificar avatar
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section
        id="dados"
        aria-label="Dados pessoais"
        className="surface scroll-mt-24 space-y-4 p-5 sm:p-6"
      >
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
          <button
            type="submit"
            disabled={isSubmitting || !canSaveName}
            className="btn btn-primary w-full disabled:cursor-not-allowed sm:w-auto"
          >
            {isSubmitting ? (
              "A guardar..."
            ) : nameSaved && !canSaveName ? (
              <>
                <Check className="size-3.5" aria-hidden="true" />
                Guardado
              </>
            ) : (
              "Guardar nome"
            )}
          </button>
        </form>
        <form
          onSubmit={(event) => void handleSubmitBio(event)}
          noValidate
          className="space-y-3 border-t border-border pt-4"
        >
          <div className="space-y-1.5">
            <div className="flex items-baseline justify-between gap-3">
              <label
                htmlFor="profile-bio"
                className="text-sm font-medium text-foreground"
              >
                Descrição curta
              </label>
              <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                {bio.length}/100
              </span>
            </div>
            <textarea
              id="profile-bio"
              name="bio"
              rows={2}
              maxLength={100}
              value={bio}
              onChange={(event) => {
                setBio(event.target.value);
                setBioSaved(false);
              }}
              placeholder="Ex.: Guitarrista e vocalista, a servir com a equipa de Louvor."
              aria-describedby="profile-bio-hint"
              className={textareaClassName}
              disabled={bioSaving}
            />
            <p
              id="profile-bio-hint"
              className="text-xs leading-relaxed text-muted-foreground"
            >
              Máximo 100 caracteres. Aparece na página inicial e no teu perfil
              de membro.
            </p>
          </div>
          <button
            type="submit"
            disabled={bioSaving || !canSaveBio}
            className="btn btn-primary w-full disabled:cursor-not-allowed sm:w-auto"
          >
            {bioSaving ? (
              "A guardar..."
            ) : bioSaved && !canSaveBio ? (
              <>
                <Check className="size-3.5" aria-hidden="true" />
                Guardado
              </>
            ) : (
              "Guardar descrição"
            )}
          </button>
        </form>
      </section>

      <section
        id="instrumentos"
        aria-label="Instrumentos e habilidades"
        className="surface scroll-mt-24 space-y-4 p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="space-y-1">
            <h2 className="section-title flex items-center gap-2">
              <SlidersHorizontal
                className="size-4 text-primary"
                aria-hidden="true"
              />
              Instrumentos e habilidades
            </h2>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Suas tags indicam preferências; a escala real e a permissão de
              ministro são definidas pelo administrador.
            </p>
          </div>
          <span className="chip shrink-0 tabular-nums">
            {selectedTags.length} selecionados
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {INSTRUMENT_TAGS.map((tag) => {
            const Icon = TAG_ICONS[tag] ?? Music2;
            const active = selectedTags.includes(tag);
            return (
              <motion.button
                key={tag}
                type="button"
                onClick={() => void toggleTag(tag)}
                aria-pressed={active}
                whileTap={{ scale: 0.94 }}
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
                  <Icon
                    className="size-3.5 text-muted-foreground"
                    aria-hidden="true"
                  />
                )}
                {tag}
              </motion.button>
            );
          })}
        </div>
      </section>

      <section
        id="tons"
        aria-label="Meus tons preferidos"
        className="surface scroll-mt-24 space-y-4 p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="section-title flex items-center gap-2">
            <KeyRound className="size-4 text-primary" aria-hidden="true" />
            Meus tons preferidos
          </h2>
          <Link
            href="/repertorio"
            prefetch
            className="btn btn-secondary btn-sm"
          >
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

      <ThemeSchemeSettings />

      <section
        id="privacidade"
        aria-label="Privacidade e dados pessoais"
        className="surface scroll-mt-24 space-y-4 p-5 sm:p-6"
      >
        <div className="space-y-1">
          <h2 className="section-title flex items-center gap-2">
            <Download className="size-4 text-primary" aria-hidden="true" />
            Privacidade e dados pessoais
          </h2>
          <p className="text-xs leading-relaxed text-muted-foreground">
            Exporte uma cópia dos seus dados pessoais em JSON ou consulte como
            esta instalação trata os dados.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void handleExportData()}
            disabled={exporting}
            className="btn btn-secondary btn-sm disabled:cursor-not-allowed"
          >
            <Download className="size-3.5" aria-hidden="true" />
            {exporting ? "A exportar..." : "Exportar os meus dados"}
          </button>
          <ClearOfflineDataButton className="btn btn-secondary btn-sm" />
          <Link href="/privacidade" className="btn btn-outline btn-sm">
            Política de privacidade
          </Link>
        </div>
      </section>
    </motion.div>
  );
}
