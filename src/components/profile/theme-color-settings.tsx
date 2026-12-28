"use client";

import { useEffect, useState } from "react";
import { Palette, RotateCcw } from "lucide-react";
import {
  applyThemeColorsInBrowser,
  DEFAULT_DARK_PRIMARY,
  DEFAULT_LIGHT_PRIMARY,
  parseUserThemeColors,
  THEME_COLORS_KEY,
  type UserThemeColors,
} from "@/lib/theme/colors";

const PRESETS: { name: string; light: string; dark: string }[] = [
  { name: "Teal", light: "#0f766e", dark: "#2dd4bf" },
  { name: "Azul", light: "#1d4ed8", dark: "#60a5fa" },
  { name: "Violeta", light: "#6d28d9", dark: "#a78bfa" },
  { name: "Rosa", light: "#be185d", dark: "#f472b6" },
  { name: "Âmbar", light: "#b45309", dark: "#fbbf24" },
];

export function ThemeColorSettings() {
  const [colors, setColors] = useState<UserThemeColors>({
    light: DEFAULT_LIGHT_PRIMARY,
    dark: DEFAULT_DARK_PRIMARY,
  });

  useEffect(() => {
    const stored = parseUserThemeColors(localStorage.getItem(THEME_COLORS_KEY));
    applyThemeColorsInBrowser(stored);
    const timer = window.setTimeout(() => setColors(stored), 0);
    return () => window.clearTimeout(timer);
  }, []);

  function update(next: UserThemeColors) {
    setColors(next);
    try {
      localStorage.setItem(THEME_COLORS_KEY, JSON.stringify(next));
    } catch {
      // Armazenamento indisponível.
    }
    applyThemeColorsInBrowser(next);
  }

  return (
    <section aria-label="Cores do tema" className="surface space-y-4 p-5 sm:p-6">
      <div className="space-y-1">
        <h2 className="section-title flex items-center gap-2">
          <Palette className="size-4 text-primary" aria-hidden="true" />
          Cores do tema
        </h2>
        <p className="text-xs leading-relaxed text-muted-foreground">
          Personalize a cor principal para o modo claro e escuro. Fica guardada
          apenas neste dispositivo.
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        {PRESETS.map((preset) => (
          <button
            key={preset.name}
            type="button"
            onClick={() => update({ light: preset.light, dark: preset.dark })}
            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border bg-background px-3.5 text-xs font-medium transition-colors hover:bg-secondary"
          >
            <span className="flex -space-x-1" aria-hidden="true">
              <span
                className="size-4 rounded-full border-2 border-background"
                style={{ backgroundColor: preset.light }}
              />
              <span
                className="size-4 rounded-full border-2 border-background"
                style={{ backgroundColor: preset.dark }}
              />
            </span>
            {preset.name}
          </button>
        ))}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="theme-light-primary" className="text-xs font-medium">
            Cor principal no modo claro
          </label>
          <div className="flex items-center gap-2">
            <input
              id="theme-light-primary"
              type="color"
              value={colors.light}
              onChange={(event) => update({ ...colors, light: event.target.value })}
              className="h-11 w-14 cursor-pointer rounded-lg border border-input bg-background p-1"
            />
            <span className="font-mono text-xs text-muted-foreground">
              {colors.light.toUpperCase()}
            </span>
          </div>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="theme-dark-primary" className="text-xs font-medium">
            Cor principal no modo escuro
          </label>
          <div className="flex items-center gap-2">
            <input
              id="theme-dark-primary"
              type="color"
              value={colors.dark}
              onChange={(event) => update({ ...colors, dark: event.target.value })}
              className="h-11 w-14 cursor-pointer rounded-lg border border-input bg-background p-1"
            />
            <span className="font-mono text-xs text-muted-foreground">
              {colors.dark.toUpperCase()}
            </span>
          </div>
        </div>
      </div>
      <button
        type="button"
        onClick={() => update({ light: DEFAULT_LIGHT_PRIMARY, dark: DEFAULT_DARK_PRIMARY })}
        className="btn btn-outline btn-sm"
      >
        <RotateCcw className="size-3.5" aria-hidden="true" />
        Repor cores predefinidas
      </button>
    </section>
  );
}
