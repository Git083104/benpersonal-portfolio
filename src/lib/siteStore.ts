import fs from "node:fs/promises";
import path from "node:path";

export type Project = {
  id: string;
  title: string;
  description: string;
  tags: string[];
  imageUrl?: string;
  githubUrl?: string;
  presentationUrl?: string;
};

export type SiteConfig = {
  theme?: "light" | "dark" | "sepia" | "ocean" | "forest" | "sunset" | "moonlight" | "retro" | "cyberpunk";
  name: string;
  subtitleLine1: string;
  subtitleLine2: string;
  quote: { text: string; author: string };
  links: {
    github: string;
    linkedin: string;
    // Legacy single email used in the sidebar "Email" link. Prefer `contact.*Email`.
    email: string;
    calendar?: string;
  };
  about: { paragraphs: string[]; profileImagePath: string };
  resume: { pdfPath: string };
  projects: Project[];
  books: { title: string; author?: string; url?: string }[];
  contact: {
    blurb: string;
    schoolEmail: string;
    personalEmail: string;
    phone: string;
    linkedinUrl: string;
  };
  footer: { year: number; line: string };
};

const DATA_PATH = path.join(process.cwd(), "data", "site.json");
const KV_KEY = "site:config";

function hasVercelKvEnv() {
  // Vercel KV uses these env vars (in Vercel dashboard) and also supports
  // local dev via `.env.local`.
  return Boolean(process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN);
}

async function getFromKv(): Promise<SiteConfig | null> {
  const { kv } = await import("@vercel/kv");
  const v = (await kv.get(KV_KEY)) as SiteConfig | null;
  return v;
}

async function saveToKv(next: SiteConfig) {
  const { kv } = await import("@vercel/kv");
  await kv.set(KV_KEY, next);
}

export async function getSiteConfig(): Promise<SiteConfig> {
  if (hasVercelKvEnv()) {
    const kvValue = await getFromKv();
    if (kvValue) return kvValue;
    // Seed KV from disk the first time.
    const raw = await fs.readFile(DATA_PATH, "utf8");
    const seeded = JSON.parse(raw) as SiteConfig;
    await saveToKv(seeded);
    return seeded;
  }
  const raw = await fs.readFile(DATA_PATH, "utf8");
  return JSON.parse(raw) as SiteConfig;
}

export async function saveSiteConfig(next: SiteConfig) {
  if (hasVercelKvEnv()) {
    await saveToKv(next);
    return;
  }
  await fs.writeFile(DATA_PATH, JSON.stringify(next, null, 2) + "\n", "utf8");
}


