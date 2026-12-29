import {
  detectInstallContext,
  shouldShowInstallTour,
  type InstallProbe,
} from "@/lib/pwa/install-tutorial";

const INSTALL_TOUR_CLOSED_EVENT = "cantico:install-tour-closed";

let installTourClosedInSession = false;

export function shouldWaitForInstallTour(
  probe: InstallProbe | null,
  tourClosed: boolean,
): boolean {
  if (!probe) return false;
  return shouldShowInstallTour(detectInstallContext(probe)) && !tourClosed;
}

export function markInstallTourClosed(): void {
  installTourClosedInSession = true;
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(INSTALL_TOUR_CLOSED_EVENT));
  }
}

export function isInstallTourClosedInSession(): boolean {
  return installTourClosedInSession;
}

export function subscribeInstallTourClosed(listener: () => void): () => void {
  if (typeof window === "undefined") return () => undefined;
  window.addEventListener(INSTALL_TOUR_CLOSED_EVENT, listener);
  return () => window.removeEventListener(INSTALL_TOUR_CLOSED_EVENT, listener);
}
