"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { motion, useReducedMotion } from "motion/react";
import { MusicianAvatar } from "@/components/avatar/musician-avatar";
import type { AvatarConfig } from "@/lib/avatar/config";
import {
  clearAvatarMorphOrigin,
  peekAvatarMorphOrigin,
  type AvatarMorphRect,
} from "@/lib/avatar/morph";

type AvatarMorphFlightState = {
  from: AvatarMorphRect;
  to: AvatarMorphRect;
};

export function AvatarMorphFlight({
  config,
  label,
  targetSelector,
}: {
  config: AvatarConfig;
  label: string;
  targetSelector: string;
}) {
  const reducedMotion = useReducedMotion();
  const [flight, setFlight] = useState<AvatarMorphFlightState | null>(null);

  useEffect(() => {
    const from = peekAvatarMorphOrigin();
    if (!from) return;
    if (reducedMotion) {
      clearAvatarMorphOrigin();
      return;
    }
    const frame = requestAnimationFrame(() => {
      const target = document.querySelector<HTMLElement>(targetSelector);
      if (!target) {
        clearAvatarMorphOrigin();
        return;
      }
      const rect = target.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      clearAvatarMorphOrigin();
      target.style.opacity = "0";
      setFlight({
        from,
        to: {
          left: rect.left,
          top: rect.top,
          width: rect.width,
          height: rect.height,
        },
      });
    });
    return () => {
      cancelAnimationFrame(frame);
      const target = document.querySelector<HTMLElement>(targetSelector);
      if (target) target.style.opacity = "";
    };
  }, [reducedMotion, targetSelector]);

  if (!flight || typeof document === "undefined") return null;

  return createPortal(
    <motion.div
      aria-hidden="true"
      className="pointer-events-none fixed z-70 origin-top-left"
      style={{
        left: flight.to.left,
        top: flight.to.top,
        width: flight.to.width,
        height: flight.to.height,
      }}
      initial={{
        x: flight.from.left - flight.to.left,
        y: flight.from.top - flight.to.top,
        scale: flight.from.width / flight.to.width,
        opacity: 0.96,
      }}
      animate={{ x: 0, y: 0, scale: 1, opacity: 1 }}
      transition={{ type: "spring", stiffness: 240, damping: 26, mass: 0.85 }}
      onAnimationComplete={() => {
        const target = document.querySelector<HTMLElement>(targetSelector);
        if (target) target.style.opacity = "";
        setFlight(null);
      }}
    >
      <MusicianAvatar
        config={config}
        size={220}
        label={label}
        decorative
        className="h-full w-full"
      />
    </motion.div>,
    document.body,
  );
}
