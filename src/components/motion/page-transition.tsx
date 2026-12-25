"use client";

import { motion } from "motion/react";
import { TRANSITION_BASE } from "@/lib/motion";

export function PageTransition({
  children,
  transitionKey,
}: {
  children: React.ReactNode;
  transitionKey?: string;
}) {
  return (
    <motion.div
      key={transitionKey}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={TRANSITION_BASE}
    >
      {children}
    </motion.div>
  );
}
