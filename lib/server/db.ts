import "server-only";

import mysql, { type Pool, type PoolConnection, type RowDataPacket } from "mysql2/promise";

let pool: Pool | null = null;
const BOOKING_CONFIG_LOCK = "studio-zenit:booking-config";

export class BookingLockError extends Error {}

function boolEnv(value: string | undefined) {
  return ["1", "true", "yes", "on"].includes(String(value || "").toLowerCase());
}

function connectionOptions() {
  if (process.env.DATABASE_URL) {
    const url = new URL(process.env.DATABASE_URL);
    if (url.protocol !== "mysql:") throw new Error("DATABASE_URL mysql:// ile başlamalıdır.");
    return {
      host: url.hostname,
      port: Number(url.port || 3306),
      user: decodeURIComponent(url.username),
      password: decodeURIComponent(url.password),
      database: url.pathname.replace(/^\//, ""),
    };
  }
  return {
    host: process.env.DB_HOST || "127.0.0.1",
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "studio_zenit",
  };
}

export function getPool(): Pool {
  if (pool) return pool;
  const config = connectionOptions();
  if (!config.database) throw new Error("MySQL veritabanı adı tanımlı değil. DB_NAME veya DATABASE_URL ayarlayın.");
  pool = mysql.createPool({
    ...config,
    waitForConnections: true,
    connectionLimit: Math.max(2, Number(process.env.DB_CONNECTION_LIMIT || 10)),
    queueLimit: 0,
    charset: "utf8mb4",
    timezone: "Z",
    dateStrings: true,
    decimalNumbers: true,
    ssl: boolEnv(process.env.DB_SSL) ? { rejectUnauthorized: process.env.DB_SSL_REJECT_UNAUTHORIZED !== "false" } : undefined,
  });
  return pool;
}

async function acquireNamedLock(connection: PoolConnection, name: string, timeoutSeconds = 5) {
  const [rows] = await connection.query<Array<RowDataPacket & { acquired: number | null }>>("SELECT GET_LOCK(?, ?) AS acquired", [name, timeoutSeconds]);
  if (Number(rows[0]?.acquired) !== 1) {
    throw new BookingLockError("Takvim güncelleniyor. Lütfen birkaç saniye sonra tekrar deneyin.");
  }
}

async function releaseNamedLock(connection: PoolConnection, name: string) {
  try { await connection.query("SELECT RELEASE_LOCK(?)", [name]); } catch { /* bağlantı kopmuş olabilir */ }
}

async function runTransaction<T>(connection: PoolConnection, fn: (connection: PoolConnection) => Promise<T>): Promise<T> {
  await connection.beginTransaction();
  try {
    const result = await fn(connection);
    await connection.commit();
    return result;
  } catch (error) {
    try { await connection.rollback(); } catch { /* bağlantı kopmuş olabilir */ }
    throw error;
  }
}

export async function withTransaction<T>(fn: (connection: PoolConnection) => Promise<T>): Promise<T> {
  const connection = await getPool().getConnection();
  try {
    return await runTransaction(connection, fn);
  } finally {
    connection.release();
  }
}

/**
 * Ayarları ve randevuları değiştiren işlemler aynı global kilidi kullanır.
 * İşlem içindeki bütün sorgular kilidi taşıyan bağlantıyı kullanır.
 */
export async function withBookingConfigLock<T>(fn: (connection: PoolConnection) => Promise<T>, date?: string): Promise<T> {
  const connection = await getPool().getConnection();
  const locks = date ? [BOOKING_CONFIG_LOCK, `studio-zenit:${date}`] : [BOOKING_CONFIG_LOCK];
  const acquired: string[] = [];
  try {
    for (const name of locks) {
      await acquireNamedLock(connection, name);
      acquired.push(name);
    }
    return await runTransaction(connection, fn);
  } finally {
    for (const name of acquired.reverse()) await releaseNamedLock(connection, name);
    connection.release();
  }
}

export function withDateLock<T>(date: string, fn: (connection: PoolConnection) => Promise<T>): Promise<T> {
  return withBookingConfigLock(fn, date);
}

export function dbDateTimeToIso(value: string | null | undefined): string | null {
  if (!value) return null;
  const normalized = value.replace(" ", "T").replace(/(\.\d{3})\d+$/, "$1");
  return normalized.endsWith("Z") ? normalized : `${normalized}Z`;
}

export function isoToDbDateTime(value: string): string {
  return new Date(value).toISOString().slice(0, 23).replace("T", " ");
}
