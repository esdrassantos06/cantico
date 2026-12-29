import { describe, expect, it } from "vitest";
import { splitMobileNav } from "./mobile-nav";

describe("splitMobileNav", () => {
  it("mantém apenas os destinos principais na barra móvel e move o resto para o menu", () => {
    const result = splitMobileNav([
      { href: "/", label: "Início" },
      { href: "/repertorio", label: "Repertório" },
      { href: "/eventos", label: "Eventos" },
      { href: "/ensaios", label: "Ensaios" },
      { href: "/agenda", label: "Agenda" },
      { href: "/historico", label: "Histórico" },
      { href: "/membros", label: "Membros" },
    ]);

    expect(result.primary.map((item) => item.href)).toEqual([
      "/",
      "/repertorio",
      "/eventos",
      "/membros",
    ]);
    expect(result.overflow.map((item) => item.href)).toEqual([
      "/ensaios",
      "/agenda",
      "/historico",
    ]);
  });
});
