"use client";

import { useState } from "react";
import { MusicianAvatar } from "@/components/avatar/musician-avatar";
import type { AvatarConfig } from "@/lib/avatar/config";

export function HomeAvatarMotion({
  config,
  name,
}: {
  config: AvatarConfig;
  name: string;
}) {
  const [instrumentPulseKey, setInstrumentPulseKey] = useState(0);

  function pulseInstrument() {
    setInstrumentPulseKey((current) => current + 1);
  }

  return (
    <div
      className="home-avatar-motion inline-flex origin-bottom"
      onPointerEnter={pulseInstrument}
      onPointerDown={pulseInstrument}
    >
      <MusicianAvatar
        config={config}
        size={72}
        label={`Avatar de ${name}`}
        instrumentPulseKey={instrumentPulseKey}
        className="h-auto w-[68px] sm:w-[76px]"
      />
    </div>
  );
}
