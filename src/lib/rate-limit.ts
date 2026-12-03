import { prisma } from "@/lib/db";

const WINDOW_MS = 60 * 60 * 1000; // 1 hour

function windowStart(now = new Date()): Date {
  return new Date(Math.floor(now.getTime() / WINDOW_MS) * WINDOW_MS);
}

export async function checkAndIncrementRateLimit(
  key: string,
  limit: number,
  now = new Date(),
): Promise<{ allowed: boolean; count: number; limit: number }> {
  const start = windowStart(now);
  const bucket = await prisma.rateLimitBucket.upsert({
    where: { key_windowStart: { key, windowStart: start } },
    create: { key, windowStart: start, count: 1 },
    update: { count: { increment: 1 } },
  });
  return { allowed: bucket.count <= limit, count: bucket.count, limit };
}

export const NOMINATION_IP_LIMIT = 5;
export const NOMINATION_EMAIL_LIMIT = 5;
export const VOTE_REQUEST_IP_LIMIT = 10;
export const VOTE_REQUEST_EMAIL_LIMIT = 5;
