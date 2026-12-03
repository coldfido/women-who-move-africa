import { NextResponse } from "next/server";
import {
  consumeMagicLink,
  createAdminSessionToken,
  setAdminSessionCookie,
} from "@/lib/admin-auth";

export const runtime = "nodejs";

async function verifyToken(token: string | null | undefined) {
  if (!token?.trim()) {
    return NextResponse.json({ error: "token_required" }, { status: 400 });
  }
  const user = await consumeMagicLink(token.trim());
  if (!user) {
    return NextResponse.json({ error: "invalid_token" }, { status: 401 });
  }
  const sessionToken = await createAdminSessionToken(user);
  await setAdminSessionCookie(sessionToken);
  return NextResponse.json({ ok: true });
}

export async function POST(req: Request) {
  let body: { token?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }
  return verifyToken(body.token);
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  return verifyToken(url.searchParams.get("token"));
}