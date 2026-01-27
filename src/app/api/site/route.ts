import { NextResponse } from "next/server";
import { isAuthed } from "@/lib/auth";
import { getSiteConfig, saveSiteConfig, type SiteConfig } from "@/lib/siteStore";

export async function GET() {
  const data = await getSiteConfig();
  return NextResponse.json({ ok: true, data, authed: await isAuthed() });
}

export async function PUT(req: Request) {
  if (!(await isAuthed())) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const body = (await req.json().catch(() => null)) as SiteConfig | null;
  if (!body) {
    return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }

  await saveSiteConfig(body);
  return NextResponse.json({ ok: true });
}


