export const THEME_COLORS_KEY = "cantico:theme-colors";
export const DEFAULT_LIGHT_PRIMARY = "#0f766e";
export const DEFAULT_DARK_PRIMARY = "#2dd4bf";

export type UserThemeColors = {
  light: string;
  dark: string;
};

export function parseUserThemeColors(raw: string | null): UserThemeColors {
  const fallback = { light: DEFAULT_LIGHT_PRIMARY, dark: DEFAULT_DARK_PRIMARY };
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw) as Partial<UserThemeColors>;
    const isHex = (value: unknown): value is string =>
      typeof value === "string" && /^#[0-9a-fA-F]{6}$/.test(value);
    return {
      light: isHex(parsed.light) ? parsed.light : fallback.light,
      dark: isHex(parsed.dark) ? parsed.dark : fallback.dark,
    };
  } catch {
    return fallback;
  }
}

export function buildThemeColorsCss(colors: UserThemeColors): string {
  return `html:not(.dark) {
  --primary: ${colors.light};
  --ring: ${colors.light};
  --sidebar-primary: ${colors.light};
  --sidebar-ring: ${colors.light};
  --accent: color-mix(in oklab, ${colors.light} 12%, #fcfcfa);
  --accent-foreground: color-mix(in oklab, ${colors.light} 82%, #18181b);
}
html.dark {
  --primary: ${colors.dark};
  --ring: ${colors.dark};
  --sidebar-primary: ${colors.dark};
  --sidebar-ring: ${colors.dark};
  --accent: color-mix(in oklab, ${colors.dark} 18%, #111214);
  --accent-foreground: color-mix(in oklab, ${colors.dark} 82%, #f4f4f0);
}`;
}

export function applyThemeColorsInBrowser(colors: UserThemeColors): void {
  let style = document.getElementById("cantico-user-theme-colors");
  if (!style) {
    style = document.createElement("style");
    style.id = "cantico-user-theme-colors";
    document.head.appendChild(style);
  }
  style.textContent = buildThemeColorsCss(colors);
}

export const EARLY_THEME_COLORS_SCRIPT = `(function(){try{var raw=localStorage.getItem(${JSON.stringify(THEME_COLORS_KEY)});if(!raw)return;var c=JSON.parse(raw);var hex=function(v){return typeof v==="string"&&/^#[0-9a-fA-F]{6}$/.test(v)};var light=hex(c.light)?c.light:"${DEFAULT_LIGHT_PRIMARY}";var dark=hex(c.dark)?c.dark:"${DEFAULT_DARK_PRIMARY}";var s=document.createElement("style");s.id="cantico-user-theme-colors";s.textContent=${JSON.stringify(buildThemeColorsCss({ light: DEFAULT_LIGHT_PRIMARY, dark: DEFAULT_DARK_PRIMARY }))}.replaceAll("${DEFAULT_LIGHT_PRIMARY}",light).replaceAll("${DEFAULT_DARK_PRIMARY}",dark);document.head.appendChild(s);}catch(e){}})();`;
