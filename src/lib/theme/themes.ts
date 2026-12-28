export const THEME_SCHEME_KEY = "cantico:theme-scheme";
export const LEGACY_THEME_COLORS_KEY = "cantico:theme-colors";

export type ThemeMode = "light" | "dark";

export type ThemePreview = {
  background: string;
  card: string;
  primary: string;
  accent: string;
  foreground: string;
};

export const THEME_SCHEMES = [
  {
    id: "teal",
    label: "Verde-água",
    description: "O esquema original do Cântico.",
    preview: {
      light: {
        background: "#fcfcfa",
        card: "#ffffff",
        primary: "#0f766e",
        accent: "#e6f7f3",
        foreground: "#18181b",
      },
      dark: {
        background: "#111214",
        card: "#16181b",
        primary: "#2dd4bf",
        accent: "#132a27",
        foreground: "#f4f4f0",
      },
    },
  },
  {
    id: "blue",
    label: "Azul",
    description: "Tons de azul calmo para estudo e culto.",
    preview: {
      light: {
        background: "#f8faff",
        card: "#ffffff",
        primary: "#1d4ed8",
        accent: "#e0ecff",
        foreground: "#111827",
      },
      dark: {
        background: "#0d1117",
        card: "#141b26",
        primary: "#60a5fa",
        accent: "#152a47",
        foreground: "#f1f5fb",
      },
    },
  },
  {
    id: "violet",
    label: "Violeta",
    description: "Um tema mais criativo, com tons roxos.",
    preview: {
      light: {
        background: "#fcfaff",
        card: "#ffffff",
        primary: "#6d28d9",
        accent: "#ede5ff",
        foreground: "#1c1726",
      },
      dark: {
        background: "#120f1a",
        card: "#1a1525",
        primary: "#a78bfa",
        accent: "#2b1d4a",
        foreground: "#f4f0fb",
      },
    },
  },
  {
    id: "rose",
    label: "Rosa",
    description: "Tons quentes e suaves de rosa.",
    preview: {
      light: {
        background: "#fffafb",
        card: "#ffffff",
        primary: "#be185d",
        accent: "#ffe4ed",
        foreground: "#24161b",
      },
      dark: {
        background: "#170f13",
        card: "#21161c",
        primary: "#f472b6",
        accent: "#3a1a2b",
        foreground: "#faf0f4",
      },
    },
  },
  {
    id: "amber",
    label: "Âmbar",
    description: "Tons dourados inspirados em luz quente.",
    preview: {
      light: {
        background: "#fffdf8",
        card: "#fffefb",
        primary: "#b45309",
        accent: "#fdebd0",
        foreground: "#241d12",
      },
      dark: {
        background: "#15110b",
        card: "#1e1810",
        primary: "#fbbf24",
        accent: "#382b14",
        foreground: "#faf5e9",
      },
    },
  },
  {
    id: "slate",
    label: "Ardósia",
    description: "Neutro e discreto, focado no conteúdo.",
    preview: {
      light: {
        background: "#f9fafb",
        card: "#ffffff",
        primary: "#334155",
        accent: "#e2e8f0",
        foreground: "#111827",
      },
      dark: {
        background: "#0f1216",
        card: "#161b22",
        primary: "#cbd5e1",
        accent: "#26303d",
        foreground: "#f1f5f9",
      },
    },
  },
  {
    id: "oled",
    label: "OLED / Off-white",
    description: "Preto absoluto no escuro e branco suave no claro.",
    preview: {
      light: {
        background: "#f7f6f2",
        card: "#fbfaf7",
        primary: "#18181b",
        accent: "#e7e4dc",
        foreground: "#141414",
      },
      dark: {
        background: "#000000",
        card: "#0a0a0a",
        primary: "#f4f3ef",
        accent: "#1c1c1a",
        foreground: "#f4f3ef",
      },
    },
  },
] as const;

export type ThemeSchemeId = (typeof THEME_SCHEMES)[number]["id"];

export type UserThemeSelection = {
  light: ThemeSchemeId;
  dark: ThemeSchemeId;
};

export const DEFAULT_THEME_SELECTION: UserThemeSelection = {
  light: "teal",
  dark: "teal",
};

const SCHEME_IDS = new Set<string>(THEME_SCHEMES.map((scheme) => scheme.id));

function isThemeSchemeId(value: unknown): value is ThemeSchemeId {
  return typeof value === "string" && SCHEME_IDS.has(value);
}

function isHexColor(value: unknown): value is string {
  return typeof value === "string" && /^#[0-9a-fA-F]{6}$/.test(value);
}

function hexToRgb(hex: string): [number, number, number] {
  return [
    Number.parseInt(hex.slice(1, 3), 16),
    Number.parseInt(hex.slice(3, 5), 16),
    Number.parseInt(hex.slice(5, 7), 16),
  ];
}

function nearestSchemeForPrimary(
  hex: string,
  mode: ThemeMode,
): ThemeSchemeId {
  const [r, g, b] = hexToRgb(hex);
  let best: ThemeSchemeId = DEFAULT_THEME_SELECTION[mode];
  let bestDistance = Number.POSITIVE_INFINITY;
  for (const scheme of THEME_SCHEMES) {
    const [cr, cg, cb] = hexToRgb(scheme.preview[mode].primary);
    const distance = (cr - r) ** 2 + (cg - g) ** 2 + (cb - b) ** 2;
    if (distance < bestDistance) {
      bestDistance = distance;
      best = scheme.id;
    }
  }
  return best;
}

function resolveModeValue(
  value: unknown,
  mode: ThemeMode,
): ThemeSchemeId {
  if (isThemeSchemeId(value)) return value;
  if (isHexColor(value)) return nearestSchemeForPrimary(value, mode);
  return DEFAULT_THEME_SELECTION[mode];
}

export function parseUserThemeSelection(
  raw: string | null,
): UserThemeSelection {
  if (!raw) return { ...DEFAULT_THEME_SELECTION };
  try {
    const parsed = JSON.parse(raw) as Partial<
      Record<ThemeMode, unknown>
    > | null;
    if (!parsed || typeof parsed !== "object") {
      return { ...DEFAULT_THEME_SELECTION };
    }
    return {
      light: resolveModeValue(parsed.light, "light"),
      dark: resolveModeValue(parsed.dark, "dark"),
    };
  } catch {
    return { ...DEFAULT_THEME_SELECTION };
  }
}

export function applyThemeSelectionInBrowser(
  selection: UserThemeSelection,
): void {
  const root = document.documentElement;
  root.dataset.themeLight = selection.light;
  root.dataset.themeDark = selection.dark;
}

const EARLY_SCHEME_DATA = THEME_SCHEMES.map((scheme) => ({
  id: scheme.id,
  light: scheme.preview.light.primary,
  dark: scheme.preview.dark.primary,
}));

export const EARLY_THEME_SELECTION_SCRIPT = `(function(){try{var d=${JSON.stringify(EARLY_SCHEME_DATA)};var ids=d.map(function(x){return x.id});var raw=localStorage.getItem(${JSON.stringify(THEME_SCHEME_KEY)})||localStorage.getItem(${JSON.stringify(LEGACY_THEME_COLORS_KEY)});if(!raw)return;var p=JSON.parse(raw);if(!p||typeof p!=="object")return;function pick(v,key){if(typeof v!=="string")return null;if(ids.indexOf(v)!==-1)return v;if(!/^#[0-9a-fA-F]{6}$/.test(v))return null;var r=parseInt(v.slice(1,3),16),g=parseInt(v.slice(3,5),16),b=parseInt(v.slice(5,7),16),best=null,dist=Infinity;for(var i=0;i<d.length;i++){var h=d[i][key].slice(1);var dr=parseInt(h.slice(0,2),16)-r,dg=parseInt(h.slice(2,4),16)-g,db=parseInt(h.slice(4,6),16)-b;var t=dr*dr+dg*dg+db*db;if(t<dist){dist=t;best=d[i].id;}}return best;}var root=document.documentElement;var l=pick(p.light,"light");var k=pick(p.dark,"dark");if(l)root.setAttribute("data-theme-light",l);if(k)root.setAttribute("data-theme-dark",k);}catch(e){}})();`;
