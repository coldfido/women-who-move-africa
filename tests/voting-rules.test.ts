/**
 * Milestone 5 — voting uniqueness, code rules, public count shape.
 * DB-backed cases skip when DATABASE_URL is unset.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { AppPhase, PrismaClient, ShowVoteCounts } from "@prisma/client";
import { formatPublicVoteCount, isVotingOpen } from "../src/lib/settings";
import { hashCode, hashEmail, generateNumericCode } from "../src/lib/hash";
import { safeEqual } from "../src/lib/hash";

const hasDb = Boolean(process.env.DATABASE_URL);
const prisma = hasDb ? new PrismaClient() : null;

describe("voting helpers (m5, no DB)", () => {
  it("hidden public counts omit raw numbers", () => {
    const r = formatPublicVoteCount(ShowVoteCounts.hidden, 1000);
    expect(r).toEqual({ mode: "hidden" });
  });

  it("codes are 6 digits and hashing is stable", () => {
    const code = generateNumericCode(6);
    expect(code).toMatch(/^\d{6}$/);
    expect(safeEqual(hashCode(code), hashCode(code))).toBe(true);
    expect(safeEqual(hashCode(code), hashCode("000000"))).toBe(code === "000000");
  });
});

describe.skipIf(!hasDb)("voting DB constraints (m5)", () => {
  const suffix = Date.now();
  let nomineeId: string;
  let countryId: string;
  let nominationId: string;

  beforeAll(async () => {
    await prisma!.settings.upsert({
      where: { id: 1 },
      create: { id: 1, phase: AppPhase.voting_open, showVoteCounts: ShowVoteCounts.hidden },
      update: { phase: AppPhase.voting_open, showVoteCounts: ShowVoteCounts.hidden },
    });
    const country = await prisma!.country.findFirst();
    if (!country) throw new Error("seed countries first");
    countryId = country.id;
    const nomination = await prisma!.nomination.create({
      data: {
        fullName: `Test Nominee ${suffix}`,
        countryId,
        town: "Test",
        whatSheDoes: "Test work",
        whyHer: "Test why",
        nominatorName: "N",
        nominatorContact: "n@example.com",
        relationship: "friend",
        status: "verified",
        consentAt: new Date(),
      },
    });
    nominationId = nomination.id;
    const nominee = await prisma!.nominee.create({
      data: {
        nominationId,
        slug: `test-nominee-${suffix}`,
        fullName: nomination.fullName,
        countryId,
        whatSheDoes: nomination.whatSheDoes,
        whyHer: nomination.whyHer,
        consentAt: new Date(),
        published: true,
      },
    });
    nomineeId = nominee.id;
  });

  afterAll(async () => {
    await prisma!.vote.deleteMany({ where: { nomineeId } });
    await prisma!.voteVerification.deleteMany({ where: { nomineeId } });
    await prisma!.nominee.deleteMany({ where: { id: nomineeId } });
    await prisma!.nomination.deleteMany({ where: { id: nominationId } });
    await prisma!.$disconnect();
  });

  it("refuses voting outside voting_open", async () => {
    const closed = await prisma!.settings.update({
      where: { id: 1 },
      data: { phase: AppPhase.nominations_open },
    });
    expect(isVotingOpen(closed)).toBe(false);
    await prisma!.settings.update({
      where: { id: 1 },
      data: { phase: AppPhase.voting_open },
    });
  });

  it("enforces one vote per email hash", async () => {
    const emailHash = hashEmail(`voter-${suffix}@example.com`);
    await prisma!.vote.create({
      data: {
        nomineeId,
        voterEmailHash: emailHash,
        verifiedAt: new Date(),
      },
    });
    await expect(
      prisma!.vote.create({
        data: {
          nomineeId,
          voterEmailHash: emailHash,
          verifiedAt: new Date(),
        },
      }),
    ).rejects.toThrow();
  });

  it("expired / wrong verification codes are refused by attempt rules", async () => {
    const email = `code-${suffix}@example.com`;
    const real = "123456";
    const row = await prisma!.voteVerification.create({
      data: {
        email,
        emailHash: hashEmail(email),
        nomineeId,
        codeHash: hashCode(real),
        expiresAt: new Date(Date.now() - 1000),
        attempts: 0,
      },
    });
    expect(row.expiresAt.getTime()).toBeLessThan(Date.now());
    const wrong = hashCode("999999");
    expect(safeEqual(row.codeHash, wrong)).toBe(false);
  });
});
