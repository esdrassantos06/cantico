"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  return (
    <button
      type="button"
      onClick={() => setTheme(isDark ? "light" : "dark")}
      aria-label="Alternar tema"
      title="Alternar tema"
      className="group inline-flex size-11 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-[background-color,color,transform] duration-200 hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:scale-95"
    >
      <Moon
        className="size-5 transition-transform duration-300 group-hover:-rotate-12 dark:hidden"
        aria-hidden="true"
      />
      <Sun
        className="hidden size-5 transition-transform duration-300 group-hover:rotate-12 dark:inline-block"
        aria-hidden="true"
      />
    </button>
  );
}
