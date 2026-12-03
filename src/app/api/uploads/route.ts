import { put } from "@vercel/blob";
import { NextResponse } from "next/server";
import { nanoid } from "nanoid";

export const runtime = "nodejs";

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

export async function POST(req: Request) {
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return NextResponse.json(
      {
        error: "upload_unavailable",
        message: "Photo upload is not available. The photo is optional — you can continue without it.",
      },
      { status: 503 },
    );
  }

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json({ error: "invalid_form" }, { status: 400 });
  }

  const raw = formData.get("file");
  if (!raw || !(raw instanceof File) || raw.size === 0) {
    return NextResponse.json({ error: "no_file" }, { status: 400 });
  }

  if (raw.size > MAX_BYTES) {
    return NextResponse.json({ error: "file_too_large" }, { status: 400 });
  }

  if (!ALLOWED_TYPES.has(raw.type)) {
    return NextResponse.json({ error: "invalid_type" }, { status: 400 });
  }

  const safeName = raw.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 80);
  const pathname = `wwma/nominations/${nanoid()}-${safeName || "photo"}`;

  const blob = await put(pathname, raw, {
    access: "public",
    token: process.env.BLOB_READ_WRITE_TOKEN,
    contentType: raw.type,
  });

  return NextResponse.json({ url: blob.url });
}