import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSettings, isVotingOpen } from "@/lib/settings";
import { getClientIpHash } from "@/lib/request-meta";
import { hashCode, hashEmail, safeEqual } from "@/lib/hash";
import { voteConfirmSchema } from "@/lib/vote-schema";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const settings = await getSettings();
  if (!isVotingOpen(settings)) {
    return NextResponse.json(
      { error: "voting_closed", message: "Voting is not open." },
      { status: 403 },
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  const parsed = voteConfirmSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "validation", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const email = parsed.data.email.trim().toLowerCase();
  const { nomineeId, code } = parsed.data;
  const emailHash = hashEmail(email);
  const codeHash = hashCode(code);

  const existingVote = await prisma.vote.findFirst({
    where: { voterEmailHash: emailHash, voidedAt: null },
  });
  if (existingVote) {
    return NextResponse.json({ error: "already_voted" }, { status: 409 });
  }

  const verification = await prisma.voteVerification.findFirst({
    where: {
      emailHash,
      nomineeId,
      consumedAt: null,
    },
    orderBy: { createdAt: "desc" },
  });

  if (!verification) {
    return NextResponse.json({ error: "invalid_code" }, { status: 400 });
  }

  if (verification.expiresAt < new Date()) {
    return NextResponse.json({ error: "invalid_code" }, { status: 400 });
  }

  if (verification.attempts >= 5) {
    return NextResponse.json({ error: "invalid_code" }, { status: 400 });
  }

  if (!safeEqual(verification.codeHash, codeHash)) {
    await prisma.voteVerification.update({
      where: { id: verification.id },
      data: { attempts: { increment: 1 } },
    });
    return NextResponse.json({ error: "invalid_code" }, { status: 400 });
  }

  const ipHash = await getClientIpHash();
  const verifiedAt = new Date();

  try {
    await prisma.$transaction(async (tx) => {
      const consumed = await tx.voteVerification.updateMany({
        where: { id: verification.id, consumedAt: null },
        data: { consumedAt: verifiedAt },
      });
      if (consumed.count !== 1) throw new Error("CONSUMED");

      await tx.vote.create({
        data: {
          nomineeId,
          voterEmailHash: emailHash,
          voterIpHash: ipHash,
          verifiedAt,
        },
      });
    });
  } catch (e) {
    if (
      e &&
      typeof e === "object" &&
      "code" in e &&
      (e as { code?: string }).code === "P2002"
    ) {
      return NextResponse.json({ error: "already_voted" }, { status: 409 });
    }
    return NextResponse.json({ error: "invalid_code" }, { status: 400 });
  }

  return NextResponse.json({ ok: true });
}