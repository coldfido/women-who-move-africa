import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireSiteAdmin } from "@/lib/admin-auth";

export const runtime = "nodejs";

export async function DELETE(
  _req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  let session;
  try {
    session = await requireSiteAdmin();
  } catch (e) {
    if (e instanceof Error && e.message === "FORBIDDEN") {
      return NextResponse.json({ error: "forbidden" }, { status: 403 });
    }
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const { id } = await ctx.params;
  if (id === session.userId) {
    return NextResponse.json({ error: "cannot_delete_self" }, { status: 400 });
  }

  await prisma.adminUser.delete({ where: { id } }).catch(() => null);
  return NextResponse.json({ ok: true });
}
