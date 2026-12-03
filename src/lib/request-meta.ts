import { headers } from "next/headers";
import { hashIp } from "@/lib/hash";

export async function getClientIp(): Promise<string> {
  const h = await headers();
  const xf = h.get("x-forwarded-for");
  if (xf) return xf.split(",")[0]?.trim() || "unknown";
  return h.get("x-real-ip") || "unknown";
}

export async function getClientIpHash(): Promise<string> {
  return hashIp(await getClientIp());
}
