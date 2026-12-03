import { createHash, createHmac, randomBytes, timingSafeEqual } from "crypto";

function pepper(): string {
  return process.env.HASH_PEPPER || process.env.AUTH_SECRET || "dev-pepper";
}

export function hashEmail(email: string): string {
  return createHmac("sha256", pepper())
    .update(email.trim().toLowerCase())
    .digest("hex");
}

export function hashIp(ip: string): string {
  return createHmac("sha256", pepper()).update(ip).digest("hex");
}

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function hashCode(code: string): string {
  return createHmac("sha256", pepper()).update(code).digest("hex");
}

export function generateNumericCode(length = 6): string {
  const max = 10 ** length;
  const n = randomBytes(4).readUInt32BE(0) % max;
  return n.toString().padStart(length, "0");
}

export function generateToken(bytes = 32): string {
  return randomBytes(bytes).toString("hex");
}

export function safeEqual(a: string, b: string): boolean {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ba.length !== bb.length) return false;
  return timingSafeEqual(ba, bb);
}

export function slugify(input: string): string {
  return input
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}
