import { NominationStatus } from "@prisma/client";
import { NextResponse } from "next/server";
import {
  adminNominationPatchSchema,
  mapPatchToNominationData,
} from "@/lib/admin-nomination-patch";
import {
  ensureConsentToken,
  findAdminNomination,
  nominationDetailInclude,
  sendNominationConsentRequest,
} from "@/lib/admin-nominations";
import { requireAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/db";

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, context: RouteContext) {
  let session;
  try {
    session = await requireAdmin();
  } catch {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const existing = await findAdminNomination(id, session);
  if (!existing) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  const parsed = adminNominationPatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "validation", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const patch = parsed.data;
  const data = mapPatchToNominationData(patch);

  let nextStatus = patch.status ?? existing.status;
  if (patch.requestConsent) {
    nextStatus = NominationStatus.consent_pending;
    data.status = NominationStatus.consent_pending;
  } else if (patch.status) {
    data.status = patch.status;
  }

  if (nextStatus === NominationStatus.consent_pending) {
    await ensureConsentToken(id);
  }

  const updated = await prisma.nomination.update({
    where: { id },
    data,
    include: nominationDetailInclude,
  });

  let consentMeta: { emailed: boolean; consentUrl: string } | undefined;
  if (patch.requestConsent) {
    const withToken = await prisma.nomination.findUnique({ where: { id } });
    if (withToken) {
      consentMeta = await sendNominationConsentRequest(withToken);
    }
  }

  return NextResponse.json({
    ok: true,
    nomination: updated,
    consent: consentMeta,
  });
}