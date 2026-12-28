import { describe, expect, it } from "vitest";
import { canShowOrganizationAdminNav } from "./organization-admin";

describe("canShowOrganizationAdminNav", () => {
  it("mostra a administração apenas a admins e master na organização", () => {
    expect(canShowOrganizationAdminNav("admin", false)).toBe(true);
    expect(canShowOrganizationAdminNav("master", false)).toBe(true);
    expect(canShowOrganizationAdminNav("leader", false)).toBe(false);
    expect(canShowOrganizationAdminNav("member", false)).toBe(false);
  });

  it("esconde a administração dentro de suborganizações", () => {
    expect(canShowOrganizationAdminNav("admin", true)).toBe(false);
    expect(canShowOrganizationAdminNav("master", true)).toBe(false);
  });
});
