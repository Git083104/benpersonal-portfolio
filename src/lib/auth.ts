import crypto from "node:crypto";
import { cookies } from "next/headers";

const COOKIE_NAME = "ben_site_session";
const ONE_WEEK_S = 60 * 60 * 24 * 7;

function mustEnv(name: string) {
  const v = process.env[name];
  if (!v) throw new Error(`Missing env var: ${name}`);
  return v;
}

function hmac(secret: string, value: string) {
  return crypto.createHmac("sha256", secret).update(value).digest("hex");
}

export function setSessionCookie(email: string) {
  const secret = mustEnv("ADMIN_SESSION_SECRET");
  const now = Date.now();
  const payload = `${email}|${now}`;
  const sig = hmac(secret, payload);
  // `cookies()` is async in newer Next.js versions.
  // Keeping this as an async helper avoids bundler/TS mismatches between environments.
  // (Mac dev can be case-insensitive / more permissive than Vercel's Linux build.)
  return cookies().then((cookieStore) =>
    cookieStore.set(COOKIE_NAME, `${payload}|${sig}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: ONE_WEEK_S,
    path: "/",
    }),
  );
}

export function clearSessionCookie() {
  return cookies().then((cookieStore) => cookieStore.set(COOKIE_NAME, "", { maxAge: 0, path: "/" }));
}

export async function isAuthed(): Promise<boolean> {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret) return false;
  const v = (await cookies()).get(COOKIE_NAME)?.value;
  if (!v) return false;
  const parts = v.split("|");
  if (parts.length !== 3) return false;
  const [email, ts, sig] = parts;
  const payload = `${email}|${ts}`;
  return hmac(secret, payload) === sig;
}

export function verifyLogin(email: string, password: string): boolean {
  const allowedEmail = mustEnv("ADMIN_EMAIL");
  const allowedPassword = mustEnv("ADMIN_PASSWORD");
  return email.toLowerCase() === allowedEmail.toLowerCase() && password === allowedPassword;
}


