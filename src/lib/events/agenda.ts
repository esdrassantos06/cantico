export function isPastEventDate(eventDate: string, todayKey: string): boolean {
  return eventDate < todayKey;
}

export function isPastEvent(
  item: { eventDate: string; status?: string },
  todayKey: string,
): boolean {
  if (item.status === "draft") return false;
  return item.eventDate < todayKey;
}

export function orderAgendaEvents<
  T extends { eventDate: string; status?: string },
>(events: readonly T[], todayKey: string): T[] {
  const upcoming = events.filter((item) => !isPastEvent(item, todayKey));
  const past = events
    .filter((item) => isPastEvent(item, todayKey))
    .sort((left, right) => right.eventDate.localeCompare(left.eventDate));
  return [...upcoming, ...past];
}

export function shouldShowUpcomingSection<T extends { eventDate: string }>(
  month: string,
  currentMonth: string,
  events: readonly T[],
  todayKey: string,
): boolean {
  if (month < currentMonth) return true;
  if (month > currentMonth) return false;
  return events.every((item) => item.eventDate < todayKey);
}
