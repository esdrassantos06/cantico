export function isValidMonth(value: string): boolean {
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(value);
}

export function shiftMonth(month: string, delta: number): string {
  const [year, monthNumber] = month.split("-").map(Number);
  const date = new Date(Date.UTC(year, monthNumber - 1 + delta, 1));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

export function getMonthGrid(month: string): (number | null)[] {
  const [year, monthNumber] = month.split("-").map(Number);
  const daysInMonth = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
  const firstDay = new Date(Date.UTC(year, monthNumber - 1, 1));
  const startOffset = (firstDay.getUTCDay() + 6) % 7;
  return [
    ...Array.from({ length: startOffset }, () => null),
    ...Array.from({ length: daysInMonth }, (_, index) => index + 1),
  ];
}

export function formatMonthLabel(month: string): string {
  const [year, monthNumber] = month.split("-").map(Number);
  return new Intl.DateTimeFormat("pt-BR", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, monthNumber - 1, 1)));
}

export function groupEventsByMonth<T extends { eventDate: string }>(
  events: readonly T[],
): { month: string; label: string; events: T[] }[] {
  const groups = new Map<string, T[]>();
  for (const event of events) {
    const month = event.eventDate.slice(0, 7);
    const current = groups.get(month);
    if (current) current.push(event);
    else groups.set(month, [event]);
  }
  return Array.from(groups.entries()).map(([month, items]) => ({
    month,
    label: formatMonthLabel(month),
    events: items,
  }));
}
