"use client";

import { useEffect, useState } from "react";
import { flushSync } from "react-dom";
import { useTheme } from "next-themes";
import { motion } from "motion/react";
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
import { runViewTransition } from "@/lib/motion/view-transition";
import { SPRING_SNAPPY } from "@/lib/motion";
import { cn } from "@/lib/utils";

export function ThemeSchemeSettings() {
  const { resolvedTheme } = useTheme();
  const [selection, setSelection] = useState<UserThemeSelection>({
    ...DEFAULT_THEME_SELECTION,
  });
  const activeMode: ThemeMode = resolvedTheme === "dark" ? "dark" : "light";
  const activeSchemeId = selection[activeMode];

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
    void runViewTransition(() => {
      flushSync(() => setSelection(next));
      try {
        localStorage.setItem(THEME_SCHEME_KEY, JSON.stringify(next));
      } catch {
        // Armazenamento indisponível.
      }
      applyThemeSelectionInBrowser(next);
    });
  }

  function update(schemeId: ThemeSchemeId) {
    save({ light: schemeId, dark: schemeId });
  }

  function reset() {
    save({ ...DEFAULT_THEME_SELECTION });
  }

  return (
    <section id="tema" aria-label="Esquema de cores" className="surface scroll-mt-24 space-y-5 p-5 sm:p-6">
      <div className="space-y-1">
        <h2 className="section-title flex items-center gap-2">
          <Palette className="size-4 text-primary" aria-hidden="true" />
          Esquema de cores
        </h2>
        <p className="text-xs leading-relaxed text-muted-foreground">
          Escolha um esquema para a aplicação. Cada opção define as cores do
          modo claro e do modo escuro e aplica-se de imediato. Fica guardada
          apenas neste dispositivo.
        </p>
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        {THEME_SCHEMES.map((scheme) => {
          const selected = activeSchemeId === scheme.id;
          return (
            <motion.button
              key={scheme.id}
              type="button"
              aria-pressed={selected}
              onClick={() => update(scheme.id)}
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.985 }}
              transition={SPRING_SNAPPY}
              className={cn(
                "group relative flex min-h-11 items-center gap-3 rounded-xl border p-3 text-left transition-[border-color,box-shadow] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                selected
                  ? "border-primary ring-2 ring-primary/40"
                  : "border-border hover:border-ring/50",
              )}
            >
              <span className="flex shrink-0 gap-1" aria-hidden="true">
                {(["light", "dark"] as const).map((mode) => {
                  const preview = scheme.preview[mode];
                  return (
                    <span
                      key={mode}
                      className="flex h-12 w-9 overflow-hidden rounded-lg border"
                      style={{
                        backgroundColor: preview.background,
                        borderColor: `${preview.foreground}33`,
                      }}
                    >
                      <span
                        className="m-1 flex flex-1 flex-col justify-between rounded-md p-1"
                        style={{ backgroundColor: preview.card }}
                      >
                        <span
                          className="h-1.5 w-4 rounded-full"
                          style={{ backgroundColor: preview.primary }}
                        />
                        <span
                          className="h-1 w-5 rounded-full"
                          style={{ backgroundColor: preview.accent }}
                        />
                      </span>
                    </span>
                  );
                })}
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
            </motion.button>
          );
        })}
      </div>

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
