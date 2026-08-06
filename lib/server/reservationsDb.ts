import "server-only";

import { randomUUID } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import type { Reservation } from "@/types";

/**
 * Tek Node.js sunucusunda çalışan, dosya tabanlı randevu deposu.
 * `data/reservations.json` kalıcı ve yazılabilir bir diskte tutulmalıdır.
 */
export interface StoredReservation extends Reservation {
  status: "pending" | "confirmed" | "cancelled";
}

const DATA_DIR = path.join(process.cwd(), "data");
const FILE = path.join(DATA_DIR, "reservations.json");
let writeChain: Promise<unknown> = Promise.resolve();

async function readFile(): Promise<StoredReservation[]> {
  try {
    const raw = await fs.readFile(FILE, "utf8");
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      throw new Error("Randevu veri dosyası dizi biçiminde değil");
    }
    return parsed as StoredReservation[];
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }
}

async function writeFile(rows: StoredReservation[]): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const temporaryFile = `${FILE}.${process.pid}.tmp`;
  await fs.writeFile(temporaryFile, JSON.stringify(rows, null, 2), "utf8");
  await fs.rename(temporaryFile, FILE);
}

export async function listReservations(): Promise<StoredReservation[]> {
  const rows = await readFile();
  return rows.sort((left, right) =>
    `${left.date}T${left.time}`.localeCompare(`${right.date}T${right.time}`),
  );
}

export async function getTakenSlots(barberId: string, date: string): Promise<string[]> {
  const rows = await readFile();
  return rows
    .filter(
      (reservation) =>
        reservation.barberId === barberId &&
        reservation.date === date &&
        reservation.status !== "cancelled",
    )
    .map((reservation) => reservation.time);
}

export type CreateInput = Omit<Reservation, "id" | "createdAt">;
export type CreateResult =
  | { ok: true; reservation: StoredReservation }
  | { ok: false; reason: "conflict" };

export async function createReservation(input: CreateInput): Promise<CreateResult> {
  const run = writeChain.then(async (): Promise<CreateResult> => {
    const rows = await readFile();
    const conflict = rows.some(
      (reservation) =>
        reservation.barberId === input.barberId &&
        reservation.date === input.date &&
        reservation.time === input.time &&
        reservation.status !== "cancelled",
    );
    if (conflict) return { ok: false, reason: "conflict" };

    const reservation: StoredReservation = {
      ...input,
      id: `res_${randomUUID()}`,
      createdAt: new Date().toISOString(),
      status: "pending",
    };
    await writeFile([...rows, reservation]);
    return { ok: true, reservation };
  });

  writeChain = run.catch(() => undefined);
  return run;
}

export async function deleteReservation(id: string): Promise<boolean> {
  const run = writeChain.then(async () => {
    const rows = await readFile();
    const next = rows.filter((reservation) => reservation.id !== id);
    if (next.length === rows.length) return false;
    await writeFile(next);
    return true;
  });
  writeChain = run.catch(() => undefined);
  return run;
}
