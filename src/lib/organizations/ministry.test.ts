import { describe, expect, it } from "vitest";
import {
  canUseWorshipTools,
  isWorshipMinistry,
  parseMinistryType,
  parseSuborganizationMinistryType,
} from "./ministry";

describe("tipo de ministério da suborganização", () => {
  it("reconhece Louvor pelo tipo explícito, independentemente do nome", () => {
    expect(
      isWorshipMinistry({ ministryType: "worship", isSuborganization: true }),
    ).toBe(true);
    expect(
      canUseWorshipTools({
        isSuborganization: true,
        ministryType: "worship",
      }),
    ).toBe(true);
  });

  it("não ativa ferramentas de Louvor noutros tipos nem na organização principal", () => {
    for (const ministryType of ["none", "diaconate", "kids", "other"]) {
      expect(isWorshipMinistry({ ministryType, isSuborganization: true })).toBe(
        false,
      );
    }
    expect(
      isWorshipMinistry({ ministryType: "worship", isSuborganization: false }),
    ).toBe(false);
    expect(
      canUseWorshipTools({
        isSuborganization: false,
        ministryType: "worship",
      }),
    ).toBe(false);
  });

  it("normaliza valores inválidos e exige um tipo de suborganização válido", () => {
    expect(parseMinistryType("worship")).toBe("worship");
    expect(parseMinistryType("desconhecido")).toBe("none");
    expect(parseSuborganizationMinistryType("kids")).toBe("kids");
    expect(parseSuborganizationMinistryType("none")).toBe("other");
    expect(parseSuborganizationMinistryType(undefined)).toBe("other");
  });
});
