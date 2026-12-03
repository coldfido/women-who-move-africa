import { NominationStatus } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin-auth";
import { findAdminNomination } from "@/lib/admin-nominations";
import { prisma } from "@/lib/db";

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ id: string }> };

const bodySchema = z.object({ published: z.boolean() });

export async function POST(req: Request, context: RouteContext) {
  let session;
  try {
    session = await requireAdmin();
  } catch {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const nomination = await findAdminNomination(id, session);
  if (!nomination) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  if (nomination.status !== NominationStatus.verified) {
    return NextResponse.json({ error: "not_verified" }, { status: 400 });
  }
  if (!nomination.consentAt) {
    return NextResponse.json({ error: "no_consent" }, { status: 400 });
  }
  if (!nomination.nominee) {
    return NextResponse.json({ error: "no_nominee" }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "validation" }, { status: 400 });
  }

  const nominee = await prisma.nominee.update({
    where: { id: nomination.nominee.id },
    data: { published: parsed.data.published },
  });

  return NextResponse.json({ ok: true, nominee });
}