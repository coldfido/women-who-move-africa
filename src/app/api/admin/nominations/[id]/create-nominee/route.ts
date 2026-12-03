import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { createNomineeFromNomination } from "@/lib/admin-nominations";

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(_req: Request, context: RouteContext) {
  let session;
  try {
    session = await requireAdmin();
  } catch {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const result = await createNomineeFromNomination(id, session);

  if ("error" in result) {
    const status =
      result.error === "not_found"
        ? 404
        : result.error === "already_exists"
          ? 409
          : 400;
    return NextResponse.json({ error: result.error }, { status });
  }

  return NextResponse.json({ ok: true, nominee: result.nominee });
}