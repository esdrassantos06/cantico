"use client";

import { useState } from "react";
import { MusicianAvatar } from "@/components/avatar/musician-avatar";
import type { AvatarConfig } from "@/lib/avatar/config";
import { cn } from "@/lib/utils";

export function AvatarMotion({
  config,
  name,
  size = 72,
  decorative = false,
  animateIdle = false,
  className,
  containerClassName,
}: {
  config?: Partial<AvatarConfig> | null;
  name: string;
  size?: number;
  decorative?: boolean;
  animateIdle?: boolean;
  className?: string;
  containerClassName?: string;
}) {
  const [instrumentPulseKey, setInstrumentPulseKey] = useState(0);

  function pulseInstrument() {
    setInstrumentPulseKey((current) => current + 1);
  }

  return (
    <div
      data-idle={animateIdle ? "true" : undefined}
      className={cn(
        "avatar-motion inline-flex origin-bottom",
        containerClassName,
      )}
      onPointerEnter={pulseInstrument}
      onPointerDown={pulseInstrument}
    >
      <MusicianAvatar
        config={config}
        size={size}
        label={decorative ? undefined : `Avatar de ${name}`}
        decorative={decorative}
        instrumentPulseKey={instrumentPulseKey}
        className={className}
      />
    </div>
  );
}
