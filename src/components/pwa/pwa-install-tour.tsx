"use client";

import { useCallback, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { InstallTourDialog } from "@/components/pwa/install-tour-dialog";
import {
  detectInstallContext,
  readInstallProbe,
  shouldShowInstallTour,
  type InstallContext,
} from "@/lib/pwa/install-tutorial";
import { markInstallTourClosed } from "@/lib/pwa/install-tour-session";

let cachedContext: InstallContext | null | undefined;

function subscribeClientState(): () => void {
  return () => undefined;
}

function getClientSnapshot(): boolean {
  return true;
}

function getServerSnapshot(): boolean {
  return false;
}

function getContextSnapshot(): InstallContext | null {
  if (typeof window === "undefined") return null;
  if (cachedContext === undefined) {
    const probe = readInstallProbe();
    cachedContext = probe ? detectInstallContext(probe) : null;
  }
  return cachedContext;
}

function getServerContextSnapshot(): InstallContext | null {
  return null;
}

export function PwaInstallTour({ active }: { active: boolean }) {
  const portalReady = useSyncExternalStore(
    subscribeClientState,
    getClientSnapshot,
    getServerSnapshot,
  );
  const context = useSyncExternalStore(
    subscribeClientState,
    getContextSnapshot,
    getServerContextSnapshot,
  );
  const [dismissed, setDismissed] = useState(false);
  const handleClose = useCallback(() => {
    markInstallTourClosed();
    setDismissed(true);
  }, []);

  if (
    !portalReady ||
    dismissed ||
    !active ||
    !context ||
    !shouldShowInstallTour(context)
  ) {
    return null;
  }

  return createPortal(
    <InstallTourDialog context={context} onCloseAction={handleClose} />,
    document.body,
  );
}
