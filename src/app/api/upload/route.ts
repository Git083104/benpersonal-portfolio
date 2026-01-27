import { NextResponse } from "next/server";
import { isAuthed } from "@/lib/auth";

export const runtime = "nodejs";

export async function POST(req: Request) {
  if (!(await isAuthed())) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  // Uses Vercel Blob when `BLOB_READ_WRITE_TOKEN` is configured.
  const token = process.env.BLOB_READ_WRITE_TOKEN;
  if (!token) {
    return NextResponse.json(
      { ok: false, error: "Uploads are not configured. Set BLOB_READ_WRITE_TOKEN in env." },
      { status: 500 },
    );
  }

  const form = await req.formData().catch(() => null);
  if (!form) return NextResponse.json({ ok: false, error: "Invalid form data" }, { status: 400 });

  const file = form.get("file");
  const folder = String(form.get("folder") ?? "uploads").replace(/[^a-zA-Z0-9/_-]/g, "");
  if (!(file instanceof File)) {
    return NextResponse.json({ ok: false, error: "Missing file" }, { status: 400 });
  }

  const { put } = await import("@vercel/blob");
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const key = `${folder}/${Date.now()}_${safeName}`;

  const blob = await put(key, file, {
    access: "public",
    token,
    addRandomSuffix: false,
    contentType: file.type || undefined,
  });

  return NextResponse.json({ ok: true, url: blob.url });
}


