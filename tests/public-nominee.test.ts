/**
 * Milestone 4 — public visibility rules for nominees.
 */
import { describe, expect, it } from "vitest";

import { isPubliclyVisible } from "../src/lib/nominee-public";

describe("public nominee visibility (m4)", () => {
  it("published + consented is visible", () => {
    expect(
      isPubliclyVisible({ published: true, consentAt: new Date() }),
    ).toBe(true);
  });

  it("unpublished returns not visible (404)", () => {
    expect(
      isPubliclyVisible({ published: false, consentAt: new Date() }),
    ).toBe(false);
  });

  it("missing consent returns not visible (404)", () => {
    expect(isPubliclyVisible({ published: true, consentAt: null })).toBe(false);
  });
});
