import "server-only";

import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { getPool } from "@/lib/server/db";
import type { RowDataPacket } from "mysql2/promise";

export const ADMIN_COOKIE = "studio_zenit_admin";
const SESSION_CONTEXT = "studio-zenit-admin-session-v2";
const DEVELOPMENT_PASSWORD = "studiozenit-dev";
const SESSION_TTL_SECONDS = 60 * 60 * 8;

export function getAdminPassword(): string | null {
  const configured = process.env.ADMIN_PASSWORD?.trim();
  if (configured) return configured;
  return process.env.NODE_ENV === "production" ? null : DEVELOPMENT_PASSWORD;
}

export function adminPasswordIsStrong(): boolean {
  const password = getAdminPassword();
  if (!password) return false;
  return password.length >= 16 && /[a-z]/.test(password) && /[A-Z]/.test(password) && /\d/.test(password);
}

function sessionSecret() {
  return process.env.ADMIN_SESSION_SECRET?.trim() || getAdminPassword();
}

function sign(payload: string, secret: string) {
  return createHmac("sha256", secret).update(`${SESSION_CONTEXT}.${payload}`).digest("base64url");
}

function safeEqual(left: string, right: string) {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function verifyAdminPassword(candidate: string) {
  const password = getAdminPassword();
  if (!password) return false;
  const candidateMac = createHmac("sha256", password).update(candidate).digest("hex");
  const expectedMac = createHmac("sha256", password).update(password).digest("hex");
  return safeEqual(candidateMac, expectedMac);
}

export function createAdminSessionToken() {
  const secret = sessionSecret();
  if (!secret) return null;
  const expiresAt = Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS;
  const nonce = randomBytes(18).toString("base64url");
  const payload = Buffer.from(JSON.stringify({ exp: expiresAt, nonce }), "utf8").toString("base64url");
  return `${payload}.${sign(payload, secret)}`;
}

function verifyAdminSessionToken(token: string): boolean {
  const secret = sessionSecret();
  if (!secret) return false;
  const [payload, signature, extra] = token.split(".");
  if (!payload || !signature || extra) return false;
  if (!safeEqual(signature, sign(payload, secret))) return false;
  try {
    const decoded = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as { exp?: unknown; nonce?: unknown };
    const exp = Number(decoded.exp);
    return Number.isInteger(exp) && exp > Math.floor(Date.now() / 1000) && typeof decoded.nonce === "string" && decoded.nonce.length >= 16;
  } catch {
    return false;
  }
}

function sessionTokenHash(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

function sessionExpiry(token: string): number | null {
  const [payload] = token.split(".");
  if (!payload) return null;
  try {
    const decoded = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as { exp?: unknown };
    const exp = Number(decoded.exp);
    return Number.isInteger(exp) ? exp : null;
  } catch { return null; }
}

export async function registerAdminSession(token: string): Promise<boolean> {
  if (!verifyAdminSessionToken(token)) return false;
  const exp = sessionExpiry(token);
  if (!exp) return false;
  const expiresAt = new Date(exp * 1000);
  const pool = getPool();
  await pool.execute("DELETE FROM admin_sessions WHERE expires_at<NOW(3) OR (revoked_at IS NOT NULL AND revoked_at<DATE_SUB(NOW(3), INTERVAL 1 DAY))");
  await pool.execute("INSERT INTO admin_sessions (token_hash,expires_at) VALUES (?,?)", [sessionTokenHash(token), expiresAt]);
  return true;
}

export async function revokeAdminSession(token: string | undefined): Promise<void> {
  if (!token) return;
  await getPool().execute("UPDATE admin_sessions SET revoked_at=NOW(3) WHERE token_hash=? AND revoked_at IS NULL", [sessionTokenHash(token)]);
}

export async function isAuthed(): Promise<boolean> {
  const store = await cookies();
  const received = store.get(ADMIN_COOKIE)?.value;
  if (!received || !verifyAdminSessionToken(received)) return false;
  const [rows] = await getPool().query<Array<RowDataPacket & { token_hash: string }>>(
    "SELECT token_hash FROM admin_sessions WHERE token_hash=? AND revoked_at IS NULL AND expires_at>NOW(3) LIMIT 1",
    [sessionTokenHash(received)],
  );
  return rows.length > 0;
}

export const ADMIN_SESSION_MAX_AGE = SESSION_TTL_SECONDS;
