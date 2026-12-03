import { NextResponse } from "next/server";
import { requestMagicLink } from "@/lib/admin-auth";

export const runtime = "nodejs";

export async function POST(req: Request) {
  let body: { email?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }
  const email = body.email?.trim();
  if (!email) {
    return NextResponse.json({ error: "email_required" }, { status: 400 });
  }
  await requestMagicLink(email);
  return NextResponse.json({ ok: true });
}