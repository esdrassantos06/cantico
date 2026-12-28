"use client";

import type { ReactNode } from "react";
import { motion } from "motion/react";

export function HomeReveal({ children }: { children: ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.44, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-8"
    >
      {children}
    </motion.div>
  );
}
