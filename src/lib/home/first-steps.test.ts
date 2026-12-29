import { describe, expect, it } from "vitest";
import {
  buildHomeFirstSteps,
  firstStepsStorageKey,
  hasIgnoredFirstSteps,
  ignoreFirstSteps,
} from "./first-steps";

describe("home first steps", () => {
  const modules = ["repertoire", "events", "agenda", "notifications"];

  it("adapta os primeiros passos para admin master, admin e líder", () => {
    const master = buildHomeFirstSteps({ modules, role: "master" });
    const admin = buildHomeFirstSteps({ modules, role: "admin" });
    const leader = buildHomeFirstSteps({ modules, role: "leader" });

    expect(master.map((step) => step.id)).toEqual([
      "organizations",
      "members",
      "avatar",
      "repertoire",
      "events",
      "notifications",
    ]);
    expect(admin.map((step) => step.id)).toEqual([
      "settings",
      "members",
      "avatar",
      "repertoire",
      "events",
      "notifications",
    ]);
    expect(leader.map((step) => step.id)).toEqual([
      "invites",
      "avatar",
      "repertoire",
      "events",
      "notifications",
    ]);
    expect(leader.find((step) => step.id === "invites")?.href).toBe(
      "/admin/convites",
    );
    expect(leader.find((step) => step.id === "events")?.href).toBe(
      "/eventos/novo",
    );
  });

  it("adapta eventos e permissões para ministros e membros comuns", () => {
    const minister = buildHomeFirstSteps({
      modules: ["repertoire", "events"],
      role: "minister",
    });
    const member = buildHomeFirstSteps({
      modules: ["repertoire", "agenda"],
      role: "member",
    });

    expect(minister.map((step) => step.id)).toEqual([
      "avatar",
      "repertoire",
      "events",
    ]);
    expect(minister.find((step) => step.id === "events")).toMatchObject({
      label: "Ver as minhas escalas",
      href: "/eventos",
    });
    expect(member.map((step) => step.id)).toEqual([
      "avatar",
      "repertoire",
      "agenda",
    ]);
    expect(member.find((step) => step.id === "agenda")?.href).toBe("/agenda");
  });

  it("guarda e lê se os primeiros passos foram ignorados", () => {
    const values = new Map<string, string>();
    const storage = {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => {
        values.set(key, value);
      },
    };

    expect(hasIgnoredFirstSteps(storage, "user-1")).toBe(false);
    ignoreFirstSteps(storage, "user-1");
    expect(values.has(firstStepsStorageKey("user-1"))).toBe(true);
    expect(hasIgnoredFirstSteps(storage, "user-1")).toBe(true);
    expect(hasIgnoredFirstSteps(storage, "user-2")).toBe(false);
  });
});
