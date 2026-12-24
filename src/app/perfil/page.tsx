"use client";

import { useState } from "react";
import {
  Check,
  Drum,
  Guitar,
  Mic2,
  MicVocal,
  Music2,
  Piano,
} from "lucide-react";
import { AdminLink } from "@/components/auth/admin-link";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { AppShell } from "@/components/layout/app-shell";
import { cn } from "@/lib/utils";

const INSTRUMENT_TAGS = [
  { label: "Bateria", icon: Drum },
  { label: "Baixo", icon: Music2 },
  { label: "Teclado", icon: Piano },
  { label: "Guitarra", icon: Guitar },
  { label: "Violão", icon: Guitar },
  { label: "Vocal", icon: MicVocal },
  { label: "Backing vocal", icon: Mic2 },
] as const;

const PREFERRED_KEYS = [
  { song: "A Casa É Sua", artist: "Casa Worship", key: "G" },
  { song: "Bondade de Deus", artist: "Isaías Saad", key: "Ab" },
  { song: "Santo Pra Sempre", artist: "Gabriel Guedes", key: "G" },
] as const;

export default function ProfilePage() {
  const [selectedTags, setSelectedTags] = useState<string[]>([
    "Violão",
    "Vocal",
  ]);

  function toggleTag(tag: string) {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((item) => item !== tag) : [...prev, tag],
    );
  }

  return (
    <AppShell>
      <div className="space-y-8">
        <div className="pb-4 border-b border-border space-y-3">
          <div className="space-y-1">
            <h1 className="text-2xl font-semibold tracking-[-0.03em]">
              Ana Paula
            </h1>
            <p className="text-sm text-muted-foreground">
              ana@igreja.org · Membro
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <AdminLink />
            <SignOutButton />
          </div>
        </div>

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
              const Icon = tag.icon;
              const active = selectedTags.includes(tag.label);
              return (
                <button
                  key={tag.label}
                  type="button"
                  onClick={() => toggleTag(tag.label)}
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
                  {tag.label}
                </button>
              );
            })}
          </div>
        </section>

        <section aria-label="Meus tons preferidos" className="space-y-2">
          <h2 className="text-sm font-medium text-muted-foreground">
            Meus tons preferidos
          </h2>
          <div className="divide-y divide-border">
            {PREFERRED_KEYS.map((item) => (
              <div
                key={item.song}
                className="flex items-center justify-between gap-3 py-3.5"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">{item.song}</p>
                  <p className="text-xs text-muted-foreground truncate mt-0.5">
                    {item.artist}
                  </p>
                </div>
                <span className="rounded-full bg-secondary px-3 py-1 text-xs font-mono font-semibold tabular-nums shrink-0">
                  {item.key}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </AppShell>
  );
}
