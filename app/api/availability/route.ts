import { NextResponse } from "next/server";
import { getAvailability } from "@/lib/server/reservationsDb";
import { currentIstanbulDateTime, isDateString } from "@/lib/server/schedule";
import { clientAddress, consumeRateLimit } from "@/lib/server/rateLimit";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request) {
  const address = clientAddress(request);
  const perClient = consumeRateLimit(`availability:${address}`, address === "unknown" ? 40 : 120, 60 * 1000);
  const global = consumeRateLimit("availability:global", 1200, 60 * 1000);
  const rate = !perClient.allowed ? perClient : global;
  if (!rate.allowed) return NextResponse.json({ error:"Çok fazla müsaitlik sorgusu gönderildi. Lütfen biraz sonra tekrar deneyin." }, { status:429, headers:{ "Retry-After":String(rate.retryAfter), "Cache-Control":"no-store" } });
  const { searchParams } = new URL(request.url);
  const barberId = searchParams.get("barberId") || "";
  const serviceId = searchParams.get("serviceId") || "";
  const date = searchParams.get("date") || "";
  if (!isDateString(date) || date < currentIstanbulDateTime().date) {
    return NextResponse.json({ error:"Geçerli ve geçmiş olmayan bir tarih gerekli" }, { status:400 });
  }
  const availability = await getAvailability(barberId, serviceId, date);
  if (!availability) return NextResponse.json({ error:"Geçerli hizmet ve personel seçimi gerekli" }, { status:400 });
  return NextResponse.json(availability, { headers:{ "Cache-Control":"no-store" } });
}
