"use client";

import { AvatarMotion } from "@/components/avatar/avatar-motion";
import type { AvatarConfig } from "@/lib/avatar/config";

export function HomeAvatarMotion({
  config,
  name,
}: {
  config: AvatarConfig;
  name: string;
}) {
  return (
    <AvatarMotion
      config={config}
      name={name}
      size={72}
      animateIdle
      containerClassName="home-avatar-motion"
      className="h-auto w-[68px] sm:w-[76px]"
    />
  );
}
