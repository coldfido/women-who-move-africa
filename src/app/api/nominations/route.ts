import { NextResponse } from "next/server";
import { NominationStatus } from "@prisma/client";
import { prisma } from "@/lib/db";
import { nominationPayloadSchema } from "@/lib/nomination-schema";
import { getSettings, isNominationsOpen } from "@/lib/settings";
import { verifyTurnstile } from "@/lib/turnstile";
import {
  checkAndIncrementRateLimit,
  NOMINATION_EMAIL_LIMIT,
  NOMINATION_IP_LIMIT,
} from "@/lib/rate-limit";
import { getClientIp, getClientIpHash } from "@/lib/request-meta";
import { nominationConfirmationEmail, sendEmail } from "@/lib/email";
import { hashEmail } from "@/lib/hash";

export const runtime = "nodejs";

function emptyToNull(v: string | null | undefined) {
  if (v == null || v === "") return null;
  return v;
}

export async function POST(req: Request) {
  const settings = await getSettings();
  if (!isNominationsOpen(settings)) {
    return NextResponse.json(
      { error: "nominations_closed", message: "Nominations are not open." },
      { status: 403 },
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  const parsed = nominationPayloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "validation", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const data = parsed.data;

  // Honeypot
  if (data.website) {
    return NextResponse.json({ ok: true, id: "ok" });
  }

  const ip = await getClientIp();
  const ipHash = await getClientIpHash();

  const captchaOk = await verifyTurnstile(data.turnstileToken, ip);
  if (!captchaOk) {
    return NextResponse.json({ error: "captcha" }, { status: 400 });
  }

  const ipLimit = await checkAndIncrementRateLimit(`nom:ip:${ipHash}`, NOMINATION_IP_LIMIT);
  if (!ipLimit.allowed) {
    return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  }

  const contactKey = data.nominatorContact.trim().toLowerCase();
  const emailLimit = await checkAndIncrementRateLimit(
    `nom:contact:${hashEmail(contactKey)}`,
    NOMINATION_EMAIL_LIMIT,
  );
  if (!emailLimit.allowed) {
    return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  }

  const country = await prisma.country.findFirst({
    where: { id: data.countryId, live: true },
  });
  if (!country) {
    return NextResponse.json({ error: "invalid_country" }, { status: 400 });
  }

  const categoryIds = data.categoryIds ?? [];
  if (categoryIds.length) {
    const count = await prisma.category.count({
      where: { id: { in: categoryIds } },
    });
    if (count !== categoryIds.length) {
      return NextResponse.json({ error: "invalid_categories" }, { status: 400 });
    }
  }

  const nomination = await prisma.nomination.create({
    data: {
      status: NominationStatus.new,
      fullName: data.fullName,
      countryId: data.countryId,
      region: emptyToNull(data.region),
      town: data.town,
      phone: emptyToNull(data.phone),
      email: emptyToNull(data.email),
      languages: emptyToNull(data.languages),
      photoUrl: emptyToNull(data.photoUrl),
      organization: emptyToNull(data.organization),
      whatSheDoes: data.whatSheDoes,
      whoBenefits: emptyToNull(data.whoBenefits),
      beneficiariesApprox: emptyToNull(data.beneficiariesApprox),
      yearsActive: emptyToNull(data.yearsActive),
      jobsOrIncomeCreated: emptyToNull(data.jobsOrIncomeCreated),
      whyHer: data.whyHer,
      specificAchievement: emptyToNull(data.specificAchievement),
      mediaLinks: emptyToNull(data.mediaLinks),
      socialOrWebsite: emptyToNull(data.socialOrWebsite),
      voucherName: emptyToNull(data.voucherName),
      voucherContact: emptyToNull(data.voucherContact),
      nominatorName: data.nominatorName,
      nominatorContact: data.nominatorContact,
      relationship: data.relationship,
      howHeard: emptyToNull(data.howHeard),
      ambassadorCode: emptyToNull(data.ambassadorCode),
      submitterIpHash: ipHash,
      categories: categoryIds.length
        ? { create: categoryIds.map((categoryId) => ({ categoryId })) }
        : undefined,
    },
  });

  const maybeEmail = data.nominatorContact.includes("@")
    ? data.nominatorContact.trim()
    : emptyToNull(data.email);

  if (maybeEmail) {
    const mail = nominationConfirmationEmail({
      nominatorName: data.nominatorName,
      nomineeName: data.fullName,
    });
    await sendEmail({ to: maybeEmail, ...mail });
  }

  return NextResponse.json({ ok: true, id: nomination.id });
}
