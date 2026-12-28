export const MINISTRY_TYPES = [
  "none",
  "worship",
  "diaconate",
  "kids",
  "other",
] as const;

export type MinistryType = (typeof MINISTRY_TYPES)[number];

export const SUBORGANIZATION_MINISTRY_TYPES = [
  "worship",
  "diaconate",
  "kids",
  "other",
] as const satisfies readonly MinistryType[];

export type SuborganizationMinistryType =
  (typeof SUBORGANIZATION_MINISTRY_TYPES)[number];

export const MINISTRY_TYPE_LABELS: Record<MinistryType, string> = {
  none: "Não se aplica",
  worship: "Louvor",
  diaconate: "Diaconia",
  kids: "Kids",
  other: "Outro ministério",
};

export function isMinistryType(value: unknown): value is MinistryType {
  return (
    typeof value === "string" &&
    (MINISTRY_TYPES as readonly string[]).includes(value)
  );
}

export function parseMinistryType(value: unknown): MinistryType {
  return isMinistryType(value) ? value : "none";
}

export function isSuborganizationMinistryType(
  value: unknown,
): value is SuborganizationMinistryType {
  return (
    typeof value === "string" &&
    (SUBORGANIZATION_MINISTRY_TYPES as readonly string[]).includes(value)
  );
}

export function parseSuborganizationMinistryType(
  value: unknown,
): SuborganizationMinistryType {
  return isSuborganizationMinistryType(value) ? value : "other";
}

export function isWorshipMinistry(input: {
  ministryType: unknown;
  isSuborganization: boolean;
}): boolean {
  return (
    input.isSuborganization &&
    parseMinistryType(input.ministryType) === "worship"
  );
}

export function canUseWorshipTools(user: {
  isSuborganization: boolean;
  ministryType: unknown;
}): boolean {
  return isWorshipMinistry({
    ministryType: user.ministryType,
    isSuborganization: user.isSuborganization,
  });
}
