export const LOGO_INVERT_THEMES = ["none", "dark", "light", "both"] as const;

export type LogoInvertTheme = (typeof LOGO_INVERT_THEMES)[number];

export const LOGO_INVERT_OPTIONS: { value: LogoInvertTheme; label: string }[] =
  [
    { value: "none", label: "Nunca" },
    { value: "dark", label: "Só no tema escuro" },
    { value: "light", label: "Só no tema claro" },
    { value: "both", label: "Em ambos os temas" },
  ];

export function isLogoInvertTheme(value: unknown): value is LogoInvertTheme {
  return (
    typeof value === "string" &&
    (LOGO_INVERT_THEMES as readonly string[]).includes(value)
  );
}

export function parseLogoInvertTheme(value: unknown): LogoInvertTheme {
  return isLogoInvertTheme(value) ? value : "none";
}

export function shouldInvertLogo(
  theme: LogoInvertTheme,
  colorScheme: "light" | "dark",
): boolean {
  return theme === "both" || theme === colorScheme;
}

export function logoInvertClass(theme: LogoInvertTheme): string | undefined {
  if (theme === "dark") return "dark:invert";
  if (theme === "light") return "invert dark:invert-0";
  if (theme === "both") return "invert";
  return undefined;
}
