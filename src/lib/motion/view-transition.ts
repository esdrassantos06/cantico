type ViewTransition = {
  finished: Promise<void>;
  updateCallbackDone: Promise<void>;
  ready: Promise<void>;
  skipTransition: () => void;
};

type ViewTransitionDocument = Document & {
  startViewTransition?: (callback: () => void | Promise<void>) => ViewTransition;
};

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

export async function runViewTransition(
  update: () => void | Promise<void>,
): Promise<void> {
  if (typeof document === "undefined") {
    await update();
    return;
  }
  const transitionDocument = document as ViewTransitionDocument;
  if (!transitionDocument.startViewTransition || prefersReducedMotion()) {
    await update();
    return;
  }

  try {
    const transition = transitionDocument.startViewTransition(update);
    transition.finished.catch(() => undefined);
    await transition.updateCallbackDone;
  } catch {
    await update();
  }
}
