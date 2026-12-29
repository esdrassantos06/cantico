"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Dices,
  RotateCcw,
  Save,
} from "lucide-react";
import { toast } from "sonner";
import { updateAvatarAction } from "@/app/perfil/avatar-actions";
import { AvatarMotion } from "@/components/avatar/avatar-motion";
import { MusicianAvatar } from "@/components/avatar/musician-avatar";
import { PageHeader } from "@/components/ui/page-header";
import {
  AVATAR_DEFAULTS,
  AVATAR_STEPS,
  avatarColor,
  avatarOptionLabel,
  avatarOptions,
  describeAvatar,
  parseAvatarConfig,
  type AvatarConfig,
  type AvatarConfigKey,
  type AvatarOption,
  type AvatarStepId,
} from "@/lib/avatar/config";
import {
  clearAvatarDraft,
  readAvatarDraft,
  readAvatarDraftChosenSteps,
  saveAvatarDraft,
  saveAvatarDraftChosenSteps,
} from "@/lib/avatar/draft";
import { saveAvatarMorphOrigin } from "@/lib/avatar/morph";
import { EASE_OUT, SPRING_SNAPPY } from "@/lib/motion";
import { cn } from "@/lib/utils";

function hasColor(options: readonly AvatarOption[]): boolean {
  return options.some((option) => Boolean(option.color));
}

function randomAvatarConfig(): AvatarConfig {
  const next: Record<AvatarConfigKey, string> = { ...AVATAR_DEFAULTS };
  for (const key of Object.keys(AVATAR_DEFAULTS) as AvatarConfigKey[]) {
    const options = avatarOptions(key);
    const picked = options[Math.floor(Math.random() * options.length)];
    if (picked) next[key] = picked.value;
  }
  return next as AvatarConfig;
}

function stageGlowColor(config: AvatarConfig): string {
  return config.instrument !== "none"
    ? avatarColor("instrumentColor", config.instrumentColor)
    : avatarColor("topColor", config.topColor);
}

function AvatarLivePreview({
  config,
  label,
  instrumentPulseKey,
  onPulse,
  glowColor,
  decorative = false,
  animateGlow = true,
  previewSource = false,
  className,
}: {
  config: AvatarConfig;
  label?: string;
  instrumentPulseKey: number;
  onPulse?: () => void;
  glowColor: string;
  decorative?: boolean;
  animateGlow?: boolean;
  previewSource?: boolean;
  className?: string;
}) {
  const reducedMotion = useReducedMotion();
  const signature = JSON.stringify(config);
  return (
    <div
      className={cn("avatar-motion relative aspect-220/260 w-full", className)}
      data-avatar-preview-source={previewSource ? "true" : undefined}
      onPointerEnter={onPulse}
      onPointerDown={onPulse}
    >
      {animateGlow ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden rounded-2xl"
        >
          <AnimatePresence initial={false}>
            <motion.div
              key={signature}
              className="size-[68%] rounded-full blur-2xl"
              style={{ backgroundColor: glowColor }}
              initial={reducedMotion ? false : { opacity: 0.34, scale: 0.82 }}
              animate={{ opacity: 0.22, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={
                reducedMotion
                  ? { duration: 0 }
                  : { duration: 0.5, ease: EASE_OUT }
              }
            />
          </AnimatePresence>
        </div>
      ) : null}
      <AnimatePresence initial={false} mode="sync">
        <motion.div
          key={signature}
          className="absolute inset-0 flex items-center justify-center"
          initial={
            reducedMotion
              ? false
              : { opacity: 0, scale: 0.9, rotate: -2, filter: "blur(4px)" }
          }
          animate={{ opacity: 1, scale: 1, rotate: 0, filter: "blur(0px)" }}
          exit={
            reducedMotion
              ? { opacity: 0 }
              : { opacity: 0, scale: 0.95, rotate: 1.5, filter: "blur(3px)" }
          }
          transition={
            reducedMotion
              ? { duration: 0 }
              : {
                  ...SPRING_SNAPPY,
                  opacity: { duration: 0.16, ease: EASE_OUT },
                  filter: { duration: 0.16, ease: EASE_OUT },
                }
          }
        >
          <MusicianAvatar
            config={config}
            size={440}
            label={label}
            decorative={decorative}
            instrumentPulseKey={instrumentPulseKey}
            className="h-full w-full"
          />
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

export function previewConfigForOption(
  config: AvatarConfig,
  key: AvatarConfigKey,
  value: string,
): AvatarConfig {
  const isolateHead = [
    "head",
    "skin",
    "eyes",
    "hair",
    "hairColor",
    "facialHair",
    "makeup",
  ].includes(key);
  const isHatPreview = key === "hat";
  const isolateClothes = [
    "top",
    "topColor",
    "bottom",
    "bottomColor",
    "shoes",
    "shoeColor",
  ].includes(key);
  return {
    ...config,
    [key]: value,
    ...(isolateHead ? { hat: "none", accessory: "none" } : {}),
    ...(isHatPreview ? { accessory: "none" } : {}),
    ...(isolateClothes ? { instrument: "none" } : {}),
  } as AvatarConfig;
}

export function AvatarEditor({
  initialConfig,
  name,
  userId,
}: {
  initialConfig: AvatarConfig;
  name: string;
  userId: string;
}) {
  const router = useRouter();
  const reducedMotion = useReducedMotion();
  const [savedConfig, setSavedConfig] = useState(() =>
    parseAvatarConfig(initialConfig),
  );
  const [config, setConfig] = useState(() => parseAvatarConfig(initialConfig));
  const [stepIndex, setStepIndex] = useState(0);
  const [saving, setSaving] = useState(false);
  const [shuffling, setShuffling] = useState(false);
  const [instrumentPulseKey, setInstrumentPulseKey] = useState(0);
  const [showFloatingPreview, setShowFloatingPreview] = useState(false);
  const [draftReady, setDraftReady] = useState(false);
  const [draftRestored, setDraftRestored] = useState(false);
  const [chosenSteps, setChosenSteps] = useState<Set<AvatarStepId>>(
    () => new Set(),
  );
  const previewRef = useRef<HTMLElement>(null);
  const shuffleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const draftLoadedRef = useRef(false);
  const stepButtonRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const didMountStepRef = useRef(false);

  useEffect(() => {
    const node = previewRef.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry) return;
        setShowFloatingPreview(
          !entry.isIntersecting && entry.boundingClientRect.top < 0,
        );
      },
      { threshold: 0 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    return () => {
      if (shuffleTimerRef.current) clearTimeout(shuffleTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (draftLoadedRef.current) return;
    draftLoadedRef.current = true;
    const frame = requestAnimationFrame(() => {
      const draft = readAvatarDraft(userId);
      if (draft && JSON.stringify(draft) !== JSON.stringify(savedConfig)) {
        const validSteps = new Set<string>(AVATAR_STEPS.map((item) => item.id));
        const storedSteps = readAvatarDraftChosenSteps(userId) ?? [];
        setChosenSteps(
          new Set(
            storedSteps.filter((stepId): stepId is AvatarStepId =>
              validSteps.has(stepId),
            ),
          ),
        );
        setConfig(draft);
        setDraftRestored(true);
      }
      setDraftReady(true);
    });
    return () => {
      cancelAnimationFrame(frame);
      draftLoadedRef.current = false;
    };
  }, [savedConfig, userId]);

  useEffect(() => {
    if (!draftReady) return;
    if (JSON.stringify(config) === JSON.stringify(savedConfig)) {
      clearAvatarDraft(userId);
    } else {
      saveAvatarDraft(userId, config);
      saveAvatarDraftChosenSteps(userId, Array.from(chosenSteps));
    }
  }, [config, savedConfig, userId, draftReady, chosenSteps]);

  useEffect(() => {
    if (!didMountStepRef.current) {
      didMountStepRef.current = true;
      return;
    }
    stepButtonRefs.current[stepIndex]?.scrollIntoView({
      behavior: reducedMotion ? "auto" : "smooth",
      block: "nearest",
      inline: "center",
    });
  }, [stepIndex, reducedMotion]);

  const step = AVATAR_STEPS[stepIndex] ?? AVATAR_STEPS[0];
  const isLastStep = stepIndex === AVATAR_STEPS.length - 1;
  const dirty = JSON.stringify(config) !== JSON.stringify(savedConfig);
  const summary = describeAvatar(config).slice(0, 4);
  const glowColor = stageGlowColor(config);

  function pulseInstrument(next: AvatarConfig) {
    if (next.instrument !== "none") {
      setInstrumentPulseKey((current) => current + 1);
    }
  }

  function markStepChosen(stepId: AvatarStepId) {
    setChosenSteps((current) => {
      if (current.has(stepId)) return current;
      const next = new Set(current);
      next.add(stepId);
      return next;
    });
  }

  function updateOption(key: AvatarConfigKey, value: string) {
    if (shuffling) return;
    const next = { ...config, [key]: value } as AvatarConfig;
    setConfig(next);
    setDraftRestored(false);
    markStepChosen(step.id);
    if (key === "instrument" || key === "instrumentColor") {
      pulseInstrument(next);
    }
  }

  function handleRandomize() {
    if (shuffling) return;
    const finish = randomAvatarConfig();
    setDraftRestored(false);
    setChosenSteps(new Set(AVATAR_STEPS.map((item) => item.id)));
    if (reducedMotion) {
      setConfig(finish);
      pulseInstrument(finish);
      return;
    }
    setShuffling(true);
    let tick = 0;
    const run = () => {
      tick += 1;
      if (tick >= 6) {
        setConfig(finish);
        pulseInstrument(finish);
        setShuffling(false);
        shuffleTimerRef.current = null;
        return;
      }
      const next = randomAvatarConfig();
      setConfig(next);
      pulseInstrument(next);
      shuffleTimerRef.current = setTimeout(run, 45 + tick * 12);
    };
    run();
  }

  function handleReset() {
    if (shuffling) return;
    setConfig(parseAvatarConfig(null));
    setChosenSteps(new Set());
    setDraftRestored(false);
  }

  function handleDiscardDraft() {
    if (saving || shuffling) return;
    clearAvatarDraft(userId);
    setConfig(parseAvatarConfig(savedConfig));
    setChosenSteps(new Set());
    setDraftRestored(false);
  }

  async function handleSave() {
    if (saving || shuffling) return;
    setSaving(true);
    try {
      const result = await updateAvatarAction(config);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      setSavedConfig(result.config);
      clearAvatarDraft(userId);
      setChosenSteps(new Set());
      setDraftRestored(false);
      toast.success(result.success);
      const preview = document.querySelector<HTMLElement>(
        '[data-avatar-preview-source="true"]',
      );
      if (preview) saveAvatarMorphOrigin(preview.getBoundingClientRect());
      router.push("/perfil");
      router.refresh();
    } catch {
      toast.error("Não foi possível guardar o avatar. Tente novamente.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6 pb-44 sm:pb-48 lg:pb-0">
      <PageHeader
        back={{ href: "/perfil", label: "Perfil" }}
        title="Editar avatar"
        description="Monte o seu músico parte a parte. As alterações ficam como rascunho até clicar em Guardar avatar."
        actions={
          <button
            type="button"
            onClick={() => void handleSave()}
            disabled={saving || shuffling || !dirty}
            className="btn btn-primary btn-sm min-h-11 disabled:cursor-not-allowed"
          >
            {saving ? (
              "A guardar..."
            ) : shuffling ? (
              "A sortear..."
            ) : dirty ? (
              <>
                <Save className="size-3.5" aria-hidden="true" />
                Guardar avatar
              </>
            ) : (
              <>
                <Check className="size-3.5" aria-hidden="true" />
                Guardado
              </>
            )}
          </button>
        }
      />

      {draftRestored && dirty ? (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-secondary/60 px-3.5 py-2.5 text-xs"
        >
          <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
            <RotateCcw className="size-3.5 text-primary" aria-hidden="true" />
            Rascunho não guardado restaurado.
          </span>
          <button
            type="button"
            onClick={handleDiscardDraft}
            disabled={saving || shuffling}
            className="font-medium text-primary underline underline-offset-4 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Descartar rascunho
          </button>
        </div>
      ) : null}

      <nav
        aria-label="Etapas do avatar"
        className="surface -mx-1 overflow-x-auto px-3 py-4 sm:px-5"
      >
        <ol className="flex min-w-155 items-start lg:min-w-0">
          {AVATAR_STEPS.map((item, index) => {
            const active = index === stepIndex;
            const chosen = chosenSteps.has(item.id);
            return (
              <li
                key={item.id}
                className="relative flex flex-1 flex-col items-center"
              >
                {index < AVATAR_STEPS.length - 1 ? (
                  <span
                    aria-hidden="true"
                    className="absolute top-3.5 left-1/2 h-0.75 w-full -translate-y-1/2 overflow-hidden rounded-full bg-border"
                  >
                    <span
                      className={cn(
                        "block h-full origin-left rounded-full bg-primary transition-transform duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)]",
                        chosen ? "scale-x-100" : "scale-x-0",
                      )}
                    />
                  </span>
                ) : null}
                <button
                  ref={(node) => {
                    stepButtonRefs.current[index] = node;
                  }}
                  type="button"
                  onClick={() => setStepIndex(index)}
                  aria-current={active ? "step" : undefined}
                  className="group relative z-10 flex min-h-11 w-full flex-col items-center gap-1.5 rounded-xl px-1 pb-1 text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span
                    className={cn(
                      "inline-flex size-7 items-center justify-center rounded-full border-2 bg-card transition-[border-color,background-color,color,box-shadow] duration-300",
                      chosen
                        ? "avatar-step-node-chosen border-primary bg-primary text-primary-foreground ring-4 ring-primary/20"
                        : active
                          ? "border-foreground text-foreground ring-4 ring-secondary"
                          : "border-border text-muted-foreground group-hover:border-foreground/50",
                    )}
                  >
                    {chosen ? (
                      <Check
                        className="size-4"
                        strokeWidth={3}
                        aria-hidden="true"
                      />
                    ) : (
                      <span
                        className={cn(
                          "size-2 rounded-full transition-colors",
                          active ? "bg-foreground" : "bg-border",
                        )}
                        aria-hidden="true"
                      />
                    )}
                  </span>
                  <span
                    className={cn(
                      "max-w-22 text-[11px] leading-tight transition-colors",
                      active
                        ? "font-semibold text-foreground"
                        : chosen
                          ? "font-medium text-foreground"
                          : "text-muted-foreground group-hover:text-foreground",
                    )}
                  >
                    {item.title}
                    {chosen ? (
                      <span className="sr-only">, escolhido</span>
                    ) : null}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </nav>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-start">
        <aside
          ref={previewRef}
          aria-label="Pré-visualização do avatar"
          aria-busy={shuffling || undefined}
          className="surface space-y-4 p-4 sm:p-5 lg:sticky lg:top-24 lg:space-y-5 lg:p-6"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="meta-label">Pré-visualização</p>
            {shuffling ? (
              <span className="text-[11px] font-medium whitespace-nowrap text-primary motion-safe:animate-pulse">
                A sortear...
              </span>
            ) : dirty ? (
              <span className="text-[11px] font-medium whitespace-nowrap text-warning">
                Por guardar
              </span>
            ) : null}
          </div>
          <p className="sr-only" role="status" aria-live="polite">
            {shuffling
              ? "A sortear um novo visual."
              : dirty
                ? "Avatar com alterações por guardar."
                : "Avatar guardado."}
          </p>
          <div className="flex items-center gap-3 sm:gap-4 lg:flex-col lg:items-stretch lg:gap-5">
            <div className="relative flex w-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-[radial-gradient(circle_at_50%_32%,var(--accent),transparent_70%)] px-1 py-1 sm:w-32 sm:px-3 sm:py-2 lg:mx-auto lg:w-full lg:max-w-90">
              <AvatarLivePreview
                config={config}
                label={`Pré-visualização do avatar de ${name}`}
                instrumentPulseKey={instrumentPulseKey}
                onPulse={() => pulseInstrument(config)}
                glowColor={glowColor}
                previewSource
                className="max-w-87"
              />
            </div>
            <div className="min-w-0 flex-1 space-y-3 lg:space-y-5">
              <div className="space-y-2 text-left lg:text-center">
                <p className="truncate text-base font-semibold tracking-[-0.02em] lg:text-lg">
                  {name}
                </p>
                <div className="hidden flex-wrap gap-1.5 sm:flex lg:justify-center">
                  {summary.map((label) => (
                    <span key={label} className="chip bg-secondary">
                      {label}
                    </span>
                  ))}
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5 border-t border-border pt-3 sm:gap-2 lg:justify-center lg:pt-4">
                <button
                  type="button"
                  onClick={handleRandomize}
                  disabled={shuffling}
                  className="btn btn-secondary btn-sm px-2.5 text-[11px] disabled:cursor-not-allowed sm:px-4 sm:text-xs"
                >
                  <Dices
                    className={cn(
                      "size-3.5",
                      shuffling && "animate-spin motion-reduce:animate-none",
                    )}
                    aria-hidden="true"
                  />
                  <span className="sm:hidden">
                    {shuffling ? "A sortear" : "Surpreender"}
                  </span>
                  <span className="hidden sm:inline">
                    {shuffling ? "A sortear..." : "Surpreender-me"}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  disabled={shuffling}
                  className="btn btn-secondary btn-sm px-2.5 text-[11px] disabled:cursor-not-allowed sm:px-4 sm:text-xs"
                >
                  <RotateCcw className="size-3.5" aria-hidden="true" />
                  <span className="sm:hidden">Repor</span>
                  <span className="hidden sm:inline">Repor padrão</span>
                </button>
              </div>
            </div>
          </div>
        </aside>

        <section
          aria-labelledby={`avatar-step-${step.id}`}
          className="surface space-y-6 p-5 sm:p-6"
        >
          <div className="space-y-1">
            <h2
              id={`avatar-step-${step.id}`}
              className="section-title text-base"
            >
              {step.title}
            </h2>
            <p className="text-xs leading-relaxed text-muted-foreground">
              {step.description}
            </p>
          </div>

          <motion.div
            key={step.id}
            initial={reducedMotion ? false : { opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{
              duration: reducedMotion ? 0 : 0.22,
              ease: EASE_OUT,
            }}
            className="space-y-7"
          >
            {step.groups.map((group) => {
              if (
                group.dependsOn &&
                config[group.dependsOn.key] === group.dependsOn.notValue
              ) {
                return null;
              }
              const options = avatarOptions(group.key);
              const selectedValue = config[group.key];
              const groupLabelId = `avatar-group-${group.key}`;
              const selectedLabel = avatarOptionLabel(group.key, selectedValue);
              const useColors = hasColor(options);

              return (
                <div
                  key={group.key}
                  role="group"
                  aria-labelledby={groupLabelId}
                  className="space-y-2.5"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                    <h3
                      id={groupLabelId}
                      className="text-sm font-semibold tracking-[-0.01em]"
                    >
                      {group.label}
                    </h3>
                    {selectedLabel ? (
                      <span className="text-[11px] text-muted-foreground">
                        {selectedLabel}
                      </span>
                    ) : null}
                  </div>

                  {useColors ? (
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-2">
                      {options.map((option) => {
                        const active = option.value === selectedValue;
                        return (
                          <button
                            key={option.value}
                            type="button"
                            aria-pressed={active}
                            onClick={() =>
                              updateOption(group.key, option.value)
                            }
                            className={cn(
                              "relative flex min-h-12 items-center gap-2.5 rounded-xl border px-3 text-left text-xs font-medium transition-colors",
                              active
                                ? "border-foreground bg-secondary text-foreground"
                                : "border-border bg-background text-foreground hover:border-input hover:bg-secondary/60",
                            )}
                          >
                            <span
                              className="relative inline-flex size-6 shrink-0 items-center justify-center rounded-full border border-black/10 shadow-inner"
                              style={{ backgroundColor: option.color }}
                              aria-hidden="true"
                            >
                              {active ? (
                                <Check
                                  className="size-3.5 text-white mix-blend-difference"
                                  strokeWidth={3}
                                />
                              ) : null}
                            </span>
                            <span className="min-w-0 flex-1 truncate">
                              {option.label}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="grid grid-cols-[repeat(auto-fill,minmax(94px,1fr))] gap-2.5">
                      {options.map((option) => {
                        const active = option.value === selectedValue;
                        const previewConfig = previewConfigForOption(
                          config,
                          group.key,
                          option.value,
                        );
                        return (
                          <button
                            key={option.value}
                            type="button"
                            aria-pressed={active}
                            onClick={() =>
                              updateOption(group.key, option.value)
                            }
                            className={cn(
                              "group relative flex min-h-32 flex-col items-center justify-end gap-2 rounded-2xl border px-2 pt-2 pb-2.5 text-center text-[11px] leading-tight font-medium transition-[border-color,background-color,transform,box-shadow] active:scale-[0.98]",
                              active
                                ? "border-primary bg-accent/60 text-foreground shadow-sm"
                                : "border-border bg-background text-foreground hover:border-input hover:bg-secondary/50",
                            )}
                          >
                            <AvatarMotion
                              config={previewConfig}
                              name={option.label}
                              size={80}
                              decorative
                              className="h-auto w-20 max-w-full transition-transform duration-200 group-hover:scale-[1.03]"
                            />
                            <span className="line-clamp-2 min-h-7 content-end">
                              {option.label}
                            </span>
                            {active ? (
                              <span
                                className="absolute top-2 right-2 inline-flex size-4 items-center justify-center rounded-full bg-primary text-primary-foreground"
                                aria-hidden="true"
                              >
                                <Check className="size-2.5" />
                              </span>
                            ) : null}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </motion.div>

          <div className="flex items-center justify-between gap-2 border-t border-border pt-4">
            <button
              type="button"
              onClick={() => setStepIndex((index) => Math.max(0, index - 1))}
              disabled={stepIndex === 0}
              className="btn btn-secondary btn-sm min-h-11 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ChevronLeft className="size-3.5" aria-hidden="true" />
              Anterior
            </button>
            {isLastStep ? (
              <button
                type="button"
                onClick={() => void handleSave()}
                disabled={saving || shuffling || !dirty}
                className="btn btn-primary btn-sm min-h-11 disabled:cursor-not-allowed"
              >
                {saving ? (
                  "A guardar..."
                ) : shuffling ? (
                  "A sortear..."
                ) : (
                  <>
                    Guardar avatar
                    <Save className="size-3.5" aria-hidden="true" />
                  </>
                )}
              </button>
            ) : (
              <button
                type="button"
                onClick={() =>
                  setStepIndex((index) =>
                    Math.min(AVATAR_STEPS.length - 1, index + 1),
                  )
                }
                className="btn btn-primary btn-sm min-h-11"
              >
                Seguinte
                <ChevronRight className="size-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </section>
      </div>

      {showFloatingPreview ? (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed right-3 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-30 lg:hidden"
        >
          <div className="rounded-2xl border border-border/80 bg-card/95 p-1.5 shadow-[0_18px_40px_-18px_rgb(var(--shadow-color)/0.45)] backdrop-blur-md">
            <AvatarLivePreview
              config={config}
              instrumentPulseKey={instrumentPulseKey}
              glowColor={glowColor}
              decorative
              animateGlow={false}
              className="w-28 sm:w-33"
            />
            {shuffling ? (
              <p className="mt-0.5 text-center text-[10px] font-medium text-primary motion-safe:animate-pulse">
                A sortear...
              </p>
            ) : dirty ? (
              <p className="mt-0.5 text-center text-[10px] font-medium text-warning">
                Por guardar
              </p>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
