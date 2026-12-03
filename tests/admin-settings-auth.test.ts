/**
 * Milestone-scoped: admin settings PATCH rejects unauthenticated callers.
 * Hits the auth helper contract used by /api/admin/settings.
 */
import { describe, expect, it, vi, beforeEach } from "vitest";

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: () => undefined,
  }),
}));

describe("admin settings auth (scoped)", () => {
  beforeEach(() => {
    vi.resetModules();
  });

  it("readAdminSession returns null without cookie", async () => {
    const { readAdminSession } = await import("../src/lib/admin-auth");
    await expect(readAdminSession()).resolves.toBeNull();
  });

  it("requireAdmin throws UNAUTHORIZED without session", async () => {
    const { requireAdmin } = await import("../src/lib/admin-auth");
    await expect(requireAdmin()).rejects.toThrow("UNAUTHORIZED");
  });

  it("requireSiteAdmin throws when unauthenticated", async () => {
    const { requireSiteAdmin } = await import("../src/lib/admin-auth");
    await expect(requireSiteAdmin()).rejects.toThrow("UNAUTHORIZED");
  });
});
