"use client";

import { useEffect, useState } from "react";
import { Check, Palette, RotateCcw } from "lucide-react";
import {
  applyThemeSelectionInBrowser,
  DEFAULT_THEME_SELECTION,
  LEGACY_THEME_COLORS_KEY,
  parseUserThemeSelection,
  THEME_SCHEME_KEY,
  THEME_SCHEMES,
  type ThemeMode,
  type ThemeSchemeId,
  type UserThemeSelection,
} from "@/lib/theme/themes";
import { cn } from "@/lib/utils";

const MODE_SECTIONS: {
  mode: ThemeMode;
  title: string;
  description: string;
}[] = [
  {
    mode: "light",
    title: "Tema claro",
    description: "Aplicado quando o dispositivo está no modo claro.",
  },
  {
    mode: "dark",
    title: "Tema escuro",
    description: "Aplicado quando o dispositivo está no modo escuro.",
  },
];

export function ThemeSchemeSettings() {
  const [selection, setSelection] = useState<UserThemeSelection>({
    ...DEFAULT_THEME_SELECTION,
  });

  useEffect(() => {
    try {
      const raw =
        localStorage.getItem(THEME_SCHEME_KEY) ??
        localStorage.getItem(LEGACY_THEME_COLORS_KEY);
      const stored = parseUserThemeSelection(raw);
      applyThemeSelectionInBrowser(stored);
      if (!localStorage.getItem(THEME_SCHEME_KEY)) {
        localStorage.setItem(THEME_SCHEME_KEY, JSON.stringify(stored));
        localStorage.removeItem(LEGACY_THEME_COLORS_KEY);
      }
      const timer = window.setTimeout(() => setSelection(stored), 0);
      return () => window.clearTimeout(timer);
    } catch {
      return undefined;
    }
  }, []);

  function save(next: UserThemeSelection) {
    setSelection(next);
    try {
      localStorage.setItem(THEME_SCHEME_KEY, JSON.stringify(next));
    } catch {
      // Armazenamento indisponível.
    }
    applyThemeSelectionInBrowser(next);
  }

  function update(mode: ThemeMode, schemeId: ThemeSchemeId) {
    save({ ...selection, [mode]: schemeId });
  }

  function reset() {
    save({ ...DEFAULT_THEME_SELECTION });
  }

  return (
    <section aria-label="Esquema de cores" className="surface space-y-5 p-5 sm:p-6">
      <div className="space-y-1">
        <h2 className="section-title flex items-center gap-2">
          <Palette className="size-4 text-primary" aria-hidden="true" />
          Esquema de cores
        </h2>
        <p className="text-xs leading-relaxed text-muted-foreground">
          Escolha um esquema completo para o modo claro e outro para o modo
          escuro. As cores aplicam-se a toda a aplicação e ficam guardadas
          apenas neste dispositivo.
        </p>
      </div>

      {MODE_SECTIONS.map((section) => (
        <div key={section.mode} className="space-y-2.5">
          <div className="space-y-0.5">
            <h3 className="text-sm font-semibold">{section.title}</h3>
            <p className="text-xs leading-relaxed text-muted-foreground">
              {section.description}
            </p>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {THEME_SCHEMES.map((scheme) => {
              const selected = selection[section.mode] === scheme.id;
              const preview = scheme.preview[section.mode];
              return (
                <button
                  key={scheme.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => update(section.mode, scheme.id)}
                  className={cn(
                    "group relative flex min-h-11 items-center gap-3 rounded-xl border p-3 text-left transition-[border-color,box-shadow,transform] hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    selected
                      ? "border-primary ring-2 ring-primary/40"
                      : "border-border hover:border-ring/50",
                  )}
                >
                  <span
                    className="flex h-12 w-16 shrink-0 overflow-hidden rounded-lg border"
                    style={{
                      backgroundColor: preview.background,
                      borderColor: `${preview.foreground}33`,
                    }}
                    aria-hidden="true"
                  >
                    <span
                      className="m-1.5 flex flex-1 flex-col justify-between rounded-md p-1"
                      style={{ backgroundColor: preview.card }}
                    >
                      <span
                        className="h-1.5 w-5 rounded-full"
                        style={{ backgroundColor: preview.primary }}
                      />
                      <span
                        className="h-1 w-7 rounded-full"
                        style={{ backgroundColor: preview.accent }}
                      />
                    </span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5 text-sm font-medium">
                      {scheme.label}
                      {selected ? (
                        <Check
                          className="size-3.5 text-primary"
                          aria-hidden="true"
                        />
                      ) : null}
                    </span>
                    <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">
                      {scheme.description}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      ))}

      <button
        type="button"
        onClick={reset}
        className="btn btn-outline btn-sm"
      >
        <RotateCcw className="size-3.5" aria-hidden="true" />
        Repor esquema predefinido
      </button>
    </section>
  );
}
