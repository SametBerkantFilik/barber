import "server-only";

import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export const ADMIN_COOKIE = "studio_zenit_admin";
const SESSION_CONTEXT = "studio-zenit-admin-session-v1";
const DEVELOPMENT_PASSWORD = "studiozenit-dev";

export function getAdminPassword(): string | null {
  const configured = process.env.ADMIN_PASSWORD?.trim();
  if (configured) return configured;
  return process.env.NODE_ENV === "production" ? null : DEVELOPMENT_PASSWORD;
}

function digest(value: string) {
  return createHash("sha256").update(value).digest();
}

function safeEqual(left: string, right: string) {
  return timingSafeEqual(digest(left), digest(right));
}

export function verifyAdminPassword(candidate: string) {
  const password = getAdminPassword();
  return Boolean(password && safeEqual(candidate, password));
}

export function createAdminSessionToken() {
  const password = getAdminPassword();
  if (!password) return null;
  return createHmac("sha256", password).update(SESSION_CONTEXT).digest("hex");
}

export async function isAuthed(): Promise<boolean> {
  const expected = createAdminSessionToken();
  if (!expected) return false;
  const store = await cookies();
  const received = store.get(ADMIN_COOKIE)?.value;
  return Boolean(received && safeEqual(received, expected));
}
