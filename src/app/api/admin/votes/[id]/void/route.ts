import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { canVoidVotes, requireAdminUser } from "@/lib/admin-auth";
import { voidVoteSchema } from "@/lib/vote-schema";

export const runtime = "nodejs";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  let session;
  try {
    session = await requireAdminUser();
  } catch {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  if (!canVoidVotes(session)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  const { id } = await params;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  const parsed = voidVoteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "validation", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const vote = await prisma.vote.findUnique({ where: { id } });
  if (!vote) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  if (vote.voidedAt) {
    return NextResponse.json({ error: "already_voided" }, { status: 400 });
  }

  await prisma.vote.update({
    where: { id },
    data: {
      voidedAt: new Date(),
      voidReason: parsed.data.reason,
    },
  });

  return NextResponse.json({ ok: true });
}