export const AVATAR_MORPH_STORAGE_KEY = "cantico:avatar-morph";

export type AvatarMorphRect = {
  left: number;
  top: number;
  width: number;
  height: number;
};

export function saveAvatarMorphOrigin(rect: DOMRect): void {
  try {
    const origin: AvatarMorphRect = {
      left: rect.left,
      top: rect.top,
      width: rect.width,
      height: rect.height,
    };
    window.sessionStorage.setItem(
      AVATAR_MORPH_STORAGE_KEY,
      JSON.stringify(origin),
    );
  } catch {
    // O morph é apenas uma melhoria visual quando o armazenamento está disponível.
  }
}

export function clearAvatarMorphOrigin(): void {
  try {
    window.sessionStorage.removeItem(AVATAR_MORPH_STORAGE_KEY);
  } catch {
    // Sem armazenamento, não há morph pendente para limpar.
  }
}

export function peekAvatarMorphOrigin(): AvatarMorphRect | null {
  try {
    const raw = window.sessionStorage.getItem(AVATAR_MORPH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AvatarMorphRect>;
    if (
      typeof parsed.left !== "number" ||
      typeof parsed.top !== "number" ||
      typeof parsed.width !== "number" ||
      typeof parsed.height !== "number" ||
      parsed.width <= 0 ||
      parsed.height <= 0
    ) {
      return null;
    }
    return {
      left: parsed.left,
      top: parsed.top,
      width: parsed.width,
      height: parsed.height,
    };
  } catch {
    return null;
  }
}
