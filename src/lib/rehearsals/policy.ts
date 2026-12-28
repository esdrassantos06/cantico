export const REHEARSAL_KINDS = ["fixed", "extraordinary"] as const;
export type RehearsalKind = (typeof REHEARSAL_KINDS)[number];

export const WEEKDAY_LABELS = [
  "Domingo",
  "Segunda-feira",
  "Terça-feira",
  "Quarta-feira",
  "Quinta-feira",
  "Sexta-feira",
  "Sábado",
] as const;

export function formatRehearsalDate(value: string): string {
  const [year, month, day] = value.split("-");
  if (!year || !month || !day) return value;
  return `${day}/${month}/${year}`;
}

export function formatRehearsalWhen(input: {
  kind: RehearsalKind;
  weekday: number | null;
  date: string | null;
  startTime: string;
}): string {
  const day =
    input.kind === "fixed"
      ? (WEEKDAY_LABELS[input.weekday ?? 0] ?? "Semana")
      : input.date
        ? formatRehearsalDate(input.date)
        : "Data por definir";
  return `${day} · ${input.startTime}`;
}
