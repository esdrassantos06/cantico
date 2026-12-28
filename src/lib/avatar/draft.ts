import { validateAvatarConfig, type AvatarConfig } from "./config";

export const AVATAR_DRAFT_STORAGE_PREFIX = "cantico:avatar-draft:";

export function avatarDraftStorageKey(userId: string): string {
  return `${AVATAR_DRAFT_STORAGE_PREFIX}${userId}`;
}

export function avatarDraftChosenStepsStorageKey(userId: string): string {
  return `${avatarDraftStorageKey(userId)}:steps`;
}

export function saveAvatarDraftChosenSteps(
  userId: string,
  stepIds: string[],
): void {
  try {
    window.localStorage.setItem(
      avatarDraftChosenStepsStorageKey(userId),
      JSON.stringify(stepIds),
    );
  } catch {
    // As etapas escolhidas são uma melhoria visual opcional.
  }
}

export function readAvatarDraftChosenSteps(userId: string): string[] | null {
  try {
    const raw = window.localStorage.getItem(
      avatarDraftChosenStepsStorageKey(userId),
    );
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    return parsed.filter((item): item is string => typeof item === "string");
  } catch {
    return null;
  }
}

export function saveAvatarDraft(userId: string, config: AvatarConfig): void {
  try {
    window.localStorage.setItem(
      avatarDraftStorageKey(userId),
      JSON.stringify(config),
    );
  } catch {
    // Sem armazenamento local, o editor continua a funcionar sem rascunho.
  }
}

export function readAvatarDraft(userId: string): AvatarConfig | null {
  try {
    const raw = window.localStorage.getItem(avatarDraftStorageKey(userId));
    if (!raw) return null;
    const parsed = validateAvatarConfig(JSON.parse(raw));
    return parsed.ok ? parsed.config : null;
  } catch {
    return null;
  }
}

export function clearAvatarDraft(userId: string): void {
  try {
    window.localStorage.removeItem(avatarDraftStorageKey(userId));
    window.localStorage.removeItem(avatarDraftChosenStepsStorageKey(userId));
  } catch {
    // Nada a limpar quando o armazenamento local está indisponível.
  }
}

export function clearAllAvatarDrafts(): void {
  try {
    const keys: string[] = [];
    for (let index = 0; index < window.localStorage.length; index += 1) {
      const key = window.localStorage.key(index);
      if (key?.startsWith(AVATAR_DRAFT_STORAGE_PREFIX)) keys.push(key);
    }
    for (const key of keys) {
      window.localStorage.removeItem(key);
    }
  } catch {
    // Sem armazenamento local não existem rascunhos para limpar.
  }
}
