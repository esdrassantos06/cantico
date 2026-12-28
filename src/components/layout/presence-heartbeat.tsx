"use client";

import { useEffect } from "react";
import { touchPresenceAction } from "@/app/presence-actions";

export function PresenceHeartbeat() {
  useEffect(() => {
    let active = true;
    function beat() {
      if (!active || document.visibilityState !== "visible") return;
      void touchPresenceAction().catch(() => undefined);
    }
    beat();
    const timer = window.setInterval(beat, 45_000);
    document.addEventListener("visibilitychange", beat);
    return () => {
      active = false;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", beat);
    };
  }, []);
  return null;
}
