export function parsePageParam(value: string | undefined): number {
  if (!value) return 1;
  const page = Number(value);
  return Number.isInteger(page) && page > 0 ? page : 1;
}

export function paginate<T>(
  items: readonly T[],
  page: number,
  pageSize = 20,
): {
  page: number;
  totalPages: number;
  totalItems: number;
  items: T[];
} {
  const totalItems = items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = (safePage - 1) * pageSize;
  return {
    page: safePage,
    totalPages,
    totalItems,
    items: items.slice(start, start + pageSize),
  };
}

export function buildPaginationHref(
  basePath: string,
  page: number,
  options?: {
    param?: string;
    params?: Record<string, string | undefined>;
  },
): string {
  const param = options?.param ?? "page";
  const searchParams = new URLSearchParams();
  for (const [key, value] of Object.entries(options?.params ?? {})) {
    if (value && !(key === param && value === "1")) {
      searchParams.set(key, value);
    }
  }
  if (page > 1) searchParams.set(param, String(page));
  const query = searchParams.toString();
  return query ? `${basePath}?${query}` : basePath;
}
