import { after, NextResponse } from "next/server";
import { isAuthed } from "@/lib/server/auth";
import { dispatchCustomerStatusNotification } from "@/lib/server/bookingNotification";
import { BookingLockError } from "@/lib/server/db";
import { readJsonBodyLimited, rejectCrossSiteMutation } from "@/lib/server/requestSecurity";
import { isReservationId, updateReservationStatus } from "@/lib/server/reservationsDb";
import type { ReservationStatus } from "@/types";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const headers = { "Cache-Control": "no-store" };
type RouteParams = { params: Promise<{ id: string }> };

function isStatus(value: unknown): value is ReservationStatus {
  return value === "pending" || value === "confirmed" || value === "cancelled";
}

function errorResponse(error: string, status: number) {
  return NextResponse.json({ error }, { status, headers });
}

async function changeStatus(id: string, status: ReservationStatus, expectedStatus?: ReservationStatus, deleted = false) {
  try {
    const result = await updateReservationStatus(id, status, expectedStatus);
    if (!result.ok) {
      switch (result.reason) {
        case "not_found":
          return errorResponse("Randevu bulunamadı.", 404);
        case "closed":
          return errorResponse("Randevunun kayıtlı saat aralığı artık çalışma planına veya randevu kurallarına uymuyor.", 409);
        case "conflict":
          return errorResponse("Randevunun kayıtlı saat aralığında başka bir aktif randevu var.", 409);
        case "status_changed":
          return errorResponse("Randevunun durumu başka bir oturumda değişti. Güncel durumu kontrol edin.", 409);
      }
    }
    if (result.previousStatus !== status && result.reservation.email && (status === "confirmed" || status === "cancelled")) {
      after(() => dispatchCustomerStatusNotification(result.reservation, status));
    }
    return NextResponse.json(deleted ? { ok: true } : { reservation: result.reservation }, { headers });
  } catch (error) {
    if (error instanceof BookingLockError) return errorResponse(error.message, 503);
    console.error("Randevu durumu güncellenemedi", error);
    return errorResponse("Randevu durumu güncellenemedi. Lütfen tekrar deneyin.", 500);
  }
}

export async function PATCH(request: Request, { params }: RouteParams) {
  const originError = rejectCrossSiteMutation(request);
  if (originError) return originError;
  if (!(await isAuthed())) return errorResponse("Yetkisiz", 401);
  const { id } = await params;
  if (!isReservationId(id)) return errorResponse("Geçersiz randevu.", 400);

  const body = await readJsonBodyLimited<{ status?: unknown; expectedStatus?: unknown }>(request, 1024);
  if (!body.ok) return errorResponse(body.error, body.status);
  const status = body.data?.status;
  const expected = body.data?.expectedStatus;
  if (!isStatus(status) || (expected !== undefined && !isStatus(expected))) {
    return errorResponse("Geçersiz randevu durumu.", 400);
  }
  return changeStatus(id, status, expected);
}

export async function DELETE(request: Request, { params }: RouteParams) {
  const originError = rejectCrossSiteMutation(request);
  if (originError) return originError;
  if (!(await isAuthed())) return errorResponse("Yetkisiz", 401);
  const { id } = await params;
  if (!isReservationId(id)) return errorResponse("Geçersiz randevu.", 400);
  return changeStatus(id, "cancelled", undefined, true);
}
