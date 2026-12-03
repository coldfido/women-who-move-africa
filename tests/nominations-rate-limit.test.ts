/**
 * Milestone 2 — rate limit + phase gate for nominations.
 * Requires DATABASE_URL and a migrated DB. Skips cleanly otherwise.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { AppPhase, PrismaClient } from "@prisma/client";
import {
  checkAndIncrementRateLimit,
  NOMINATION_IP_LIMIT,
} from "../src/lib/rate-limit";
import { isNominationsOpen } from "../src/lib/settings";

const hasDb = Boolean(process.env.DATABASE_URL);
const prisma = hasDb ? new PrismaClient() : null;

describe.skipIf(!hasDb)("nomination rate limit + phase (m2)", () => {
  const key = `test:nom:ip:${Date.now()}`;

  beforeAll(async () => {
    process.env.SKIP_TURNSTILE = "true";
    await prisma!.settings.upsert({
      where: { id: 1 },
      create: { id: 1, phase: AppPhase.nominations_open },
      update: { phase: AppPhase.nominations_open },
    });
  });

  afterAll(async () => {
    await prisma!.rateLimitBucket.deleteMany({ where: { key } });
    await prisma!.$disconnect();
  });

  it(`allows ${NOMINATION_IP_LIMIT} submissions then blocks the next (6th)`, async () => {
    for (let i = 1; i <= NOMINATION_IP_LIMIT; i++) {
      const r = await checkAndIncrementRateLimit(key, NOMINATION_IP_LIMIT);
      expect(r.allowed).toBe(true);
      expect(r.count).toBe(i);
    }
    const blocked = await checkAndIncrementRateLimit(key, NOMINATION_IP_LIMIT);
    expect(blocked.allowed).toBe(false);
    expect(blocked.count).toBe(NOMINATION_IP_LIMIT + 1);
  });

  it("phase gate refuses nominations when not nominations_open", async () => {
    const closed = await prisma!.settings.update({
      where: { id: 1 },
      data: { phase: AppPhase.coming_soon },
    });
    expect(isNominationsOpen(closed)).toBe(false);
    await prisma!.settings.update({
      where: { id: 1 },
      data: { phase: AppPhase.nominations_open },
    });
  });
});
