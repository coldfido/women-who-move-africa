import { NextResponse } from "next/server";
import { AdminRole } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireSiteAdmin } from "@/lib/admin-auth";

export const runtime = "nodejs";

async function unauthorized() {
  return NextResponse.json({ error: "unauthorized" }, { status: 401 });
}

async function forbidden() {
  return NextResponse.json({ error: "forbidden" }, { status: 403 });
}

export async function GET() {
  try {
    await requireSiteAdmin();
  } catch (e) {
    if (e instanceof Error && e.message === "FORBIDDEN") return forbidden();
    return unauthorized();
  }

  const users = await prisma.adminUser.findMany({
    orderBy: { createdAt: "asc" },
    include: { country: { select: { id: true, name: true, code: true } } },
  });
  return NextResponse.json({ users });
}

const createSchema = z.object({
  email: z.string().email(),
  role: z.nativeEnum(AdminRole),
  countryId: z.string().nullable().optional(),
});

export async function POST(req: Request) {
  try {
    await requireSiteAdmin();
  } catch (e) {
    if (e instanceof Error && e.message === "FORBIDDEN") return forbidden();
    return unauthorized();
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "validation" }, { status: 400 });
  }

  const email = parsed.data.email.trim().toLowerCase();
  if (parsed.data.role === "coordinator" && !parsed.data.countryId) {
    return NextResponse.json(
      { error: "coordinator_needs_country" },
      { status: 400 },
    );
  }

  const user = await prisma.adminUser.upsert({
    where: { email },
    create: {
      email,
      role: parsed.data.role,
      countryId:
        parsed.data.role === "coordinator" ? parsed.data.countryId ?? null : null,
    },
    update: {
      role: parsed.data.role,
      countryId:
        parsed.data.role === "coordinator" ? parsed.data.countryId ?? null : null,
    },
  });

  return NextResponse.json({ user });
}
