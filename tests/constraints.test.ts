import { describe, expect, it } from "vitest";
import { readFileSync } from "fs";
import { join } from "path";
import {
  formatPublicVoteCount,
  isNominationsOpen,
  isVotingOpen,
} from "../src/lib/settings";
import { AppPhase, ShowVoteCounts, type Settings } from "@prisma/client";
import { nominationPayloadSchema } from "../src/lib/nomination-schema";
import {
  AFRICAN_COUNTRY_CODES,
  CATEGORY_SLUGS,
  MAIN_CATEGORY_COUNT,
  SPECIAL_CATEGORY_COUNT,
} from "../prisma/seed-data";

function baseSettings(over: Partial<Settings> = {}): Settings {
  return {
    id: 1,
    phase: AppPhase.coming_soon,
    showVoteCounts: ShowVoteCounts.hidden,
    phaseOpensAt: null,
    phaseClosesAt: null,
    nominationsOpenAt: null,
    nominationsCloseAt: null,
    votingOpenAt: null,
    votingCloseAt: null,
    updatedAt: new Date(),
    ...over,
  };
}

describe("schema constraints (static)", () => {
  const schema = readFileSync(join(process.cwd(), "prisma/schema.prisma"), "utf8");

  it("Vote.voterEmailHash is unique (one People's Choice vote per email)", () => {
    expect(schema).toMatch(/voterEmailHash\s+String\s+@unique/);
  });

  it("Settings is a singleton row (id default 1)", () => {
    expect(schema).toMatch(/model Settings[\s\S]*id\s+Int\s+@id\s+@default\(1\)/);
  });

  it("Nominee requires consentAt and published flag", () => {
    expect(schema).toMatch(/model Nominee[\s\S]*published\s+Boolean/);
    expect(schema).toMatch(/model Nominee[\s\S]*consentAt\s+DateTime/);
  });

  it("Nomination status enum covers the review pipeline", () => {
    for (const status of [
      "new",
      "shortlisted",
      "consent_pending",
      "verified",
      "rejected",
    ]) {
      expect(schema).toContain(status);
    }
  });

  it("AppPhase covers all lifecycle phases", () => {
    for (const phase of [
      "coming_soon",
      "nominations_open",
      "verification",
      "profiles_published",
      "voting_open",
      "results",
    ]) {
      expect(schema).toContain(phase);
    }
  });

  it("seed data has 7 main + 5 special awards and 54 African countries", () => {
    expect(CATEGORY_SLUGS).toHaveLength(MAIN_CATEGORY_COUNT + SPECIAL_CATEGORY_COUNT);
    expect(CATEGORY_SLUGS).toHaveLength(12);
    expect(CATEGORY_SLUGS[0]).toBe("entrepreneurship-economic-empowerment");
    expect(CATEGORY_SLUGS).toContain("peoples-choice");
    expect(CATEGORY_SLUGS[CATEGORY_SLUGS.length - 1]).toBe("african-grassroots-woman");
    expect(AFRICAN_COUNTRY_CODES).toHaveLength(54);
    expect(new Set(AFRICAN_COUNTRY_CODES).size).toBe(54);
  });


});

describe("phase gates", () => {
  it("nominations only when phase is nominations_open and within window", () => {
    expect(isNominationsOpen(baseSettings({ phase: AppPhase.nominations_open }))).toBe(
      true,
    );
    expect(isNominationsOpen(baseSettings({ phase: AppPhase.voting_open }))).toBe(false);
    expect(
      isNominationsOpen(
        baseSettings({
          phase: AppPhase.nominations_open,
          nominationsCloseAt: new Date("2020-01-01"),
        }),
      ),
    ).toBe(false);
  });

  it("voting only when phase is voting_open and within window", () => {
    expect(isVotingOpen(baseSettings({ phase: AppPhase.voting_open }))).toBe(true);
    expect(isVotingOpen(baseSettings({ phase: AppPhase.nominations_open }))).toBe(false);
  });
});

describe("show_vote_counts public shape", () => {
  it("hidden never includes a count", () => {
    const result = formatPublicVoteCount(ShowVoteCounts.hidden, 999);
    expect(result).toEqual({ mode: "hidden" });
    expect(result).not.toHaveProperty("count");
  });

  it("live exposes raw count", () => {
    expect(formatPublicVoteCount(ShowVoteCounts.live, 42)).toEqual({
      mode: "live",
      count: 42,
    });
  });

  it("tiers never expose raw count", () => {
    const result = formatPublicVoteCount(ShowVoteCounts.tiers, 250);
    expect(result.mode).toBe("tiers");
    expect(result).not.toHaveProperty("count");
  });
});

describe("nomination payload constraints", () => {
  const valid = {
    fullName: "Amina Diallo",
    countryId: "ck_country",
    town: "Dakar",
    whatSheDoes: "Runs a cooperative",
    whyHer: "Transformed local markets",
    nominatorName: "Joe",
    nominatorContact: "joe@example.com",
    relationship: "friend" as const,
    confirmTrue: true as const,
    agreePrivacy: true as const,
  };

  it("requires confirmations and core story fields", () => {
    expect(nominationPayloadSchema.safeParse(valid).success).toBe(true);
    expect(
      nominationPayloadSchema.safeParse({ ...valid, confirmTrue: false }).success,
    ).toBe(false);
    expect(nominationPayloadSchema.safeParse({ ...valid, fullName: "" }).success).toBe(
      false,
    );
  });

  it("rejects filled honeypot", () => {
    expect(
      nominationPayloadSchema.safeParse({ ...valid, website: "http://spam" }).success,
    ).toBe(false);
  });
});
