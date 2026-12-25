"use client";

import { MotionConfig } from "motion/react";
import { EASE_OUT, TRANSITION_BASE } from "@/lib/motion";

export function MotionProvider({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig
      reducedMotion="user"
      transition={{ ...TRANSITION_BASE, ease: EASE_OUT }}
    >
      {children}
    </MotionConfig>
  );
}
