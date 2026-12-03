import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSettings, isVotingOpen } from "@/lib/settings";
import { verifyTurnstile } from "@/lib/turnstile";
import {
  checkAndIncrementRateLimit,
  VOTE_REQUEST_EMAIL_LIMIT,
  VOTE_REQUEST_IP_LIMIT,
} from "@/lib/rate-limit";
import { getClientIp, getClientIpHash } from "@/lib/request-meta";
import { voteCodeEmail, sendEmail } from "@/lib/email";
import { generateNumericCode, hashCode, hashEmail } from "@/lib/hash";
import { voteRequestCodeSchema } from "@/lib/vote-schema";
import { isPubliclyVisible, publishedNomineeWhere } from "@/lib/nominee-public";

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

  const parsed = voteRequestCodeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "validation", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const email = parsed.data.email.trim().toLowerCase();
  const { nomineeId, turnstileToken } = parsed.data;

  const ip = await getClientIp();
  const ipHash = await getClientIpHash();

  const captchaOk = await verifyTurnstile(turnstileToken, ip);
  if (!captchaOk) {
    return NextResponse.json({ error: "captcha" }, { status: 400 });
  }

  const ipLimit = await checkAndIncrementRateLimit(
    `vote:req:ip:${ipHash}`,
    VOTE_REQUEST_IP_LIMIT,
  );
  if (!ipLimit.allowed) {
    return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  }

  const emailHash = hashEmail(email);
  const emailLimit = await checkAndIncrementRateLimit(
    `vote:req:email:${emailHash}`,
    VOTE_REQUEST_EMAIL_LIMIT,
  );
  if (!emailLimit.allowed) {
    return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  }

  const existingVote = await prisma.vote.findFirst({
    where: { voterEmailHash: emailHash, voidedAt: null },
  });
  if (existingVote) {
    return NextResponse.json({ error: "already_voted" }, { status: 409 });
  }

  const nominee = await prisma.nominee.findFirst({
    where: { id: nomineeId, ...publishedNomineeWhere() },
  });
  if (!nominee || !isPubliclyVisible(nominee)) {
    return NextResponse.json({ error: "invalid_nominee" }, { status: 400 });
  }

  const code = generateNumericCode(6);
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

  await prisma.voteVerification.create({
    data: {
      email,
      emailHash,
      nomineeId,
      codeHash: hashCode(code),
      expiresAt,
      ipHash,
    },
  });

  const mail = voteCodeEmail({ code, nomineeName: nominee.fullName });
  const sent = await sendEmail({ to: email, ...mail });
  if (!sent.ok && !sent.skipped) {
    return NextResponse.json({ error: "email_failed" }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}