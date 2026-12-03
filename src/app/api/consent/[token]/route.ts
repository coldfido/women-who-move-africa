import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ token: string }> };

export async function POST(_req: Request, context: RouteContext) {
  const { token } = await context.params;
  if (!token?.trim()) {
    return NextResponse.json({ error: "invalid" }, { status: 400 });
  }

  const nomination = await prisma.nomination.findUnique({
    where: { consentToken: token.trim() },
  });
  if (!nomination) {
    return NextResponse.json({ error: "invalid" }, { status: 404 });
  }
  if (nomination.consentAt) {
    return NextResponse.json({ ok: true, already: true });
  }

  const consentAt = new Date();
  await prisma.nomination.update({
    where: { id: nomination.id },
    data: { consentAt },
  });

  const nominee = await prisma.nominee.findUnique({
    where: { nominationId: nomination.id },
  });
  if (nominee && !nominee.consentAt) {
    await prisma.nominee.update({
      where: { id: nominee.id },
      data: { consentAt },
    });
  }

  return NextResponse.json({ ok: true });
}