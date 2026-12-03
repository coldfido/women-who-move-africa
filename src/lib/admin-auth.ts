import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { prisma } from "@/lib/db";
import { generateToken, hashToken } from "@/lib/hash";
import { adminMagicLinkEmail, sendEmail } from "@/lib/email";
import type { AdminRole, AdminUser } from "@prisma/client";

const COOKIE = "wwma_admin";
const SESSION_DAYS = 7;

function secretKey() {
  return new TextEncoder().encode(
    process.env.AUTH_SECRET || "dev-auth-secret-change-me",
  );
}

export type AdminSession = {
  email: string;
  role: AdminRole;
  countryId: string | null;
  userId: string;
};

export async function createAdminSessionToken(user: AdminUser): Promise<string> {
  return new SignJWT({
    email: user.email,
    role: user.role,
    countryId: user.countryId,
    userId: user.id,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DAYS}d`)
    .sign(secretKey());
}

export async function readAdminSession(): Promise<AdminSession | null> {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secretKey());
    return {
      email: String(payload.email),
      role: payload.role as AdminRole,
      countryId: (payload.countryId as string | null) ?? null,
      userId: String(payload.userId),
    };
  } catch {
    return null;
  }
}

export async function setAdminSessionCookie(token: string) {
  const jar = await cookies();
  jar.set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
}

export async function clearAdminSessionCookie() {
  const jar = await cookies();
  jar.delete(COOKIE);
}

export async function requireAdmin(): Promise<AdminSession> {
  const session = await readAdminSession();
  if (!session) throw new Error("UNAUTHORIZED");
  return session;
}

/** Any signed-in admin or coordinator. */
export async function requireAdminUser(): Promise<AdminSession> {
  return requireAdmin();
}

/** Site-wide admin (not country coordinator). */
export async function requireSiteAdmin(): Promise<AdminSession> {
  const session = await requireAdmin();
  if (session.role !== "admin") throw new Error("FORBIDDEN");
  return session;
}

export function canVoidVotes(session: AdminSession): boolean {
  return session.role === "admin";
}

export async function requestMagicLink(emailRaw: string): Promise<{ ok: true }> {
  const email = emailRaw.trim().toLowerCase();
  const user = await prisma.adminUser.findUnique({ where: { email } });
  // Always return ok to avoid email enumeration
  if (!user) return { ok: true };

  const token = generateToken(24);
  const tokenHash = hashToken(token);
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000);
  await prisma.adminMagicLink.create({
    data: { email, tokenHash, expiresAt },
  });

  const base = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const url = `${base}/admin/verify?token=${token}`;
  const mail = adminMagicLinkEmail({ url });
  await sendEmail({ to: email, ...mail });
  return { ok: true };
}

export async function consumeMagicLink(token: string): Promise<AdminUser | null> {
  const tokenHash = hashToken(token);
  const link = await prisma.adminMagicLink.findUnique({ where: { tokenHash } });
  if (!link || link.usedAt || link.expiresAt < new Date()) return null;

  const user = await prisma.adminUser.findUnique({ where: { email: link.email } });
  if (!user) return null;

  await prisma.adminMagicLink.update({
    where: { id: link.id },
    data: { usedAt: new Date() },
  });
  return user;
}

export function nominationVisibilityWhere(session: AdminSession) {
  if (session.role === "coordinator") {
    if (!session.countryId) return { id: "__none__" };
    return { countryId: session.countryId };
  }
  return {};
}
