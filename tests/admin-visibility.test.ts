/**
 * Milestone 3 — coordinator country isolation (constraint-level).
 */
import { describe, expect, it } from "vitest";
import { nominationVisibilityWhere, type AdminSession } from "../src/lib/admin-auth";

describe("admin nomination visibility (m3)", () => {
  it("admins see all nominations", () => {
    const session: AdminSession = {
      email: "admin@example.com",
      role: "admin",
      countryId: null,
      userId: "1",
    };
    expect(nominationVisibilityWhere(session)).toEqual({});
  });

  it("coordinators are scoped to their country only", () => {
    const session: AdminSession = {
      email: "coord@example.com",
      role: "coordinator",
      countryId: "country_ke",
      userId: "2",
    };
    expect(nominationVisibilityWhere(session)).toEqual({ countryId: "country_ke" });
  });

  it("coordinators without a country see nothing", () => {
    const session: AdminSession = {
      email: "coord@example.com",
      role: "coordinator",
      countryId: null,
      userId: "3",
    };
    expect(nominationVisibilityWhere(session)).toEqual({ id: "__none__" });
  });
});
