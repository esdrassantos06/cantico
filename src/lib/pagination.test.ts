import { describe, expect, it } from "vitest";
import {
  buildPaginationHref,
  paginate,
  parsePageParam,
} from "./pagination";

describe("pagination", () => {
  it("interpreta páginas inválidas como 1", () => {
    expect(parsePageParam(undefined)).toBe(1);
    expect(parsePageParam("0")).toBe(1);
    expect(parsePageParam("-2")).toBe(1);
    expect(parsePageParam("abc")).toBe(1);
    expect(parsePageParam("3")).toBe(3);
  });

  it("calcula páginas e limita a página pedida ao intervalo válido", () => {
    const items = Array.from({ length: 45 }, (_, index) => index);
    expect(paginate(items, 1, 20)).toEqual({
      page: 1,
      totalPages: 3,
      totalItems: 45,
      items: items.slice(0, 20),
    });
    expect(paginate(items, 99, 20).page).toBe(3);
    expect(paginate(items, 99, 20).items).toEqual(items.slice(40));
    expect(paginate([], 2, 20)).toEqual({
      page: 1,
      totalPages: 1,
      totalItems: 0,
      items: [],
    });
  });

  it("constrói links preservando parâmetros e omitindo page=1", () => {
    expect(buildPaginationHref("/eventos", 1)).toBe("/eventos");
    expect(buildPaginationHref("/eventos", 2)).toBe("/eventos?page=2");
    expect(
      buildPaginationHref("/admin/convites", 2, {
        param: "invitesPage",
        params: { page: "3" },
      }),
    ).toBe("/admin/convites?page=3&invitesPage=2");
  });
});
