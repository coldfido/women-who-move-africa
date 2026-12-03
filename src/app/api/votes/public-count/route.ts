import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { publishedNomineeWhere, isPubliclyVisible } from "@/lib/nominee-public";
import { formatPublicVoteCount, getSettings } from "@/lib/settings";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const nomineeId = searchParams.get("nomineeId");
  if (!nomineeId) {
    return NextResponse.json({ error: "missing_nominee_id" }, { status: 400 });
  }

  const nominee = await prisma.nominee.findFirst({
    where: { id: nomineeId, ...publishedNomineeWhere() },
    select: { id: true, published: true, consentAt: true },
  });
  if (!nominee || !isPubliclyVisible(nominee)) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  const settings = await getSettings();
  const count = await prisma.vote.count({
    where: { nomineeId, voidedAt: { equals: null } },
  });

  const payload = formatPublicVoteCount(settings.showVoteCounts, count);
  return NextResponse.json(payload);
}