import { NextResponse } from "next/server";
import { AppPhase, ShowVoteCounts } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireAdmin, requireSiteAdmin } from "@/lib/admin-auth";
import { getAdminSettingsDashboard } from "@/lib/admin-settings-dashboard";
import {
  adminSettingsPatchSchema,
  mapSettingsPatchToData,
} from "@/lib/admin-settings-patch";

export const runtime = "nodejs";

async function unauthorized() {
  return NextResponse.json({ error: "unauthorized" }, { status: 401 });
}

async function forbidden() {
  return NextResponse.json({ error: "forbidden" }, { status: 403 });
}

export async function GET() {
  try {
    await requireAdmin();
  } catch {
    return unauthorized();
  }

  const dash = await getAdminSettingsDashboard();
  return NextResponse.json({
    settings: dash.settings,
    nominationsOpen: dash.nominationsOpen,
    votingOpen: dash.votingOpen,
    publishedNomineeCount: dash.publishedNomineeCount,
    nominationCounts: dash.nominationCounts,
    voteCount: dash.voteCount,
    resendConfigured: dash.resendConfigured,
  });
}

export async function PATCH(req: Request) {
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

  const parsed = adminSettingsPatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "validation", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const data = mapSettingsPatchToData(parsed.data);
  const settings = await prisma.settings.upsert({
    where: { id: 1 },
    create: {
      id: 1,
      phase: (data.phase as AppPhase | undefined) ?? AppPhase.coming_soon,
      showVoteCounts:
        (data.showVoteCounts as ShowVoteCounts | undefined) ??
        ShowVoteCounts.hidden,
      nominationsOpenAt: (data.nominationsOpenAt as Date | null | undefined) ?? null,
      nominationsCloseAt: (data.nominationsCloseAt as Date | null | undefined) ?? null,
      votingOpenAt: (data.votingOpenAt as Date | null | undefined) ?? null,
      votingCloseAt: (data.votingCloseAt as Date | null | undefined) ?? null,
    },
    update: data,
  });

  return NextResponse.json({ settings });
}
