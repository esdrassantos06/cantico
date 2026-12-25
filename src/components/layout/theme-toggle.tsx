"use client";

import { AnimatePresence, motion } from "motion/react";
import {Moon, Sun} from "lucide-react";
import { useTheme } from "next-themes";
import { TRANSITION_FAST } from "@/lib/motion";

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  return (
    <button
      type="button"
      onClick={() => setTheme(isDark ? "light" : "dark")}
      aria-label={isDark ? "Ativar tema claro" : "Ativar tema escuro"}
      title={isDark ? "Ativar tema claro" : "Ativar tema escuro"}
      className="group inline-flex size-11 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-[background-color,color,transform] duration-200 hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:scale-95"
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={isDark ? "sun" : "moon"}
          initial={{ opacity: 0, rotate: isDark ? -25 : 25, scale: 0.82 }}
          animate={{ opacity: 1, rotate: 0, scale: 1 }}
          exit={{ opacity: 0, rotate: isDark ? -25 : 25, scale: 0.82 }}
          transition={TRANSITION_FAST}
          className="inline-flex"
        >
          {isDark ? (
            <Sun
              className="size-5 transition-transform duration-300 group-hover:rotate-12"
              aria-hidden="true"
            />
          ) : (
            <Moon
              className="size-5 transition-transform duration-300 group-hover:-rotate-12"
              aria-hidden="true"
            />
          )}
        </motion.span>
      </AnimatePresence>
    </button>
  );
}
