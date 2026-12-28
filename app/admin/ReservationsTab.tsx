import { useState } from "react";
import { timeToMinutes } from "@/lib/server/schedule";
import type { Reservation, ReservationStatus, SiteSettings } from "@/types";

type DateFilter = "upcoming" | "today" | "future" | "past" | "all";
type StatusFilter = ReservationStatus | "active" | "all";

interface ReservationsTabProps {
  reservations: Reservation[];
  settings: SiteSettings;
  today: string;
  minuteOfDay: number;
  busy: string | null;
  loading: boolean;
  historyLimited: boolean;
  onStatus: (reservation: Reservation, status: "confirmed" | "cancelled") => void;
  onMarkSeen: (ids: string[]) => void;
  onLoadHistory: () => void;
}

const actionClass = "min-h-10 border px-3 py-2 text-sm transition-colors disabled:opacity-50";
const statusLabels: Record<ReservationStatus, string> = {
  pending: "Onay bekliyor",
  confirmed: "Onaylandı",
  cancelled: "İptal edildi",
};
const statusColors: Record<ReservationStatus, string> = {
  pending: "bg-amber-500/10 text-amber-200",
  confirmed: "bg-emerald-500/10 text-emerald-200",
  cancelled: "bg-rose-500/10 text-rose-200",
};

function formatDay(value: string) {
  return new Date(value + "T12:00:00+03:00").toLocaleDateString("tr-TR", {
    weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Istanbul",
  });
}

export default function ReservationsTab({
  reservations, settings, today, minuteOfDay, busy, loading, historyLimited, onStatus, onMarkSeen, onLoadHistory,
}: ReservationsTabProps) {
  const [query, setQuery] = useState("");
  const [barberFilter, setBarberFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState<DateFilter>("upcoming");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("active");
  const [onlyUnseen, setOnlyUnseen] = useState(false);

  const active = reservations.filter((item) => item.status !== "cancelled");
  const todayCount = active.filter((item) => item.date === today).length;
  const futureCount = active.filter((item) => item.date > today).length;
  const pendingCount = active.filter((item) => item.status === "pending" && item.date >= today).length;
  const unseenCount = reservations.filter((item) => !item.adminSeenAt).length;
  const barberNames = new Map(settings.barbers.map((barber) => [barber.id, barber.bookingName]));
  const serviceNames = new Map(settings.services.map((service) => [service.id, service.name]));
  const assignedBarbers = new Set(reservations.map((item) => item.barberId));
  const search = query.trim().toLocaleLowerCase("tr-TR");
  const phoneSearch = /^[0-9\s+()-]+$/.test(search) ? search.replace(/\D/g, "") : "";

  const filtered = reservations.filter((item) => {
    if (barberFilter !== "all" && item.barberId !== barberFilter) return false;
    if (dateFilter === "today" && item.date !== today) return false;
    if (dateFilter === "upcoming" && item.date < today) return false;
    if (dateFilter === "future" && item.date <= today) return false;
    if (dateFilter === "past" && item.date >= today) return false;
    if (statusFilter === "active" && item.status === "cancelled") return false;
    if (statusFilter !== "all" && statusFilter !== "active" && item.status !== statusFilter) return false;
    if (onlyUnseen && item.adminSeenAt) return false;
    if (!search) return true;
    const contact = [item.name, item.phone, item.email].join(" ").toLocaleLowerCase("tr-TR");
    return contact.includes(search) || (phoneSearch.length > 0 && item.phone.replace(/\D/g, "").includes(phoneSearch));
  });
  filtered.sort((a, b) => {
    const byDate = dateFilter === "past" || dateFilter === "all"
      ? b.date.localeCompare(a.date)
      : a.date.localeCompare(b.date);
    return byDate || a.time.localeCompare(b.time);
  });

  const grouped = new Map<string, Reservation[]>();
  for (const item of filtered) {
    const group = grouped.get(item.date);
    if (group) group.push(item);
    else grouped.set(item.date, [item]);
  }
  const unseenIds = filtered.filter((item) => !item.adminSeenAt).map((item) => item.id);

  function showPeriod(period: DateFilter, status: StatusFilter = "active", unseen = false) {
    setDateFilter(period);
    setStatusFilter(status);
    setOnlyUnseen(unseen);
    setBarberFilter("all");
    setQuery("");
  }

  return (
    <section aria-labelledby="reservations-heading">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 id="reservations-heading" className="font-display text-4xl font-medium text-bone sm:text-5xl">Randevular</h1>
          <p className="mt-3 text-sm leading-6 text-muted">Online randevular müsaitlik doğrulanınca otomatik onaylanır.</p>
        </div>
        {unseenIds.length > 0 && (
          <button
            type="button"
            className={actionClass + " border-brass/40 text-brass hover:bg-brass/10"}
            disabled={busy !== null}
            onClick={() => onMarkSeen(unseenIds)}
          >
            {busy === "seen" ? "İşaretleniyor…" : unseenIds.length + " randevuyu görüldü işaretle"}
          </button>
        )}
      </div>

      <div className="mt-7 grid grid-cols-2 gap-3 md:grid-cols-4">
        <CountButton label="Bugün" count={todayCount} onClick={() => showPeriod("today")} />
        <CountButton label="İleri tarihli" count={futureCount} onClick={() => showPeriod("future")} />
        <CountButton label="Görülmemiş" count={unseenCount} onClick={() => showPeriod("all", "all", true)} />
        {pendingCount > 0 && (
          <CountButton label="Onay bekleyen" count={pendingCount} onClick={() => showPeriod("upcoming", "pending")} />
        )}
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_repeat(3,minmax(0,10rem))]">
        <label className="min-w-0">
          <span className="mb-1.5 block text-sm text-muted">Müşteri ara</span>
          <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="İsim, telefon veya e-posta" className="input" />
        </label>
        <label>
          <span className="mb-1.5 block text-sm text-muted">Personel</span>
          <select value={barberFilter} onChange={(event) => setBarberFilter(event.target.value)} className="input">
            <option value="all">Tüm personel</option>
            {settings.barbers.filter((barber) => !barber.archived || assignedBarbers.has(barber.id)).map((barber) => (
              <option key={barber.id} value={barber.id}>{barber.bookingName}</option>
            ))}
          </select>
        </label>
        <label>
          <span className="mb-1.5 block text-sm text-muted">Tarih</span>
          <select value={dateFilter} onChange={(event) => setDateFilter(event.target.value as DateFilter)} className="input">
            <option value="upcoming">Bugün ve sonrası</option>
            <option value="today">Bugün</option>
            <option value="future">İleri tarihli</option>
            <option value="past">Geçmiş</option>
            <option value="all">Tüm tarihler</option>
          </select>
        </label>
        <label>
          <span className="mb-1.5 block text-sm text-muted">Durum</span>
          <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as StatusFilter)} className="input">
            <option value="active">Aktif</option>
            <option value="all">Tüm durumlar</option>
            {Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <label className="flex items-center gap-2 text-sm text-bone">
          <input type="checkbox" checked={onlyUnseen} onChange={(event) => setOnlyUnseen(event.target.checked)} />
          Sadece görülmemiş randevular
        </label>
        <p className="text-sm text-muted">{loading ? "Randevular yükleniyor…" : filtered.length + " kayıt"}</p>
      </div>

      <div className="mt-7 space-y-7" aria-busy={loading}>
        {[...grouped].map(([date, items]) => (
          <section key={date}>
            <h2 className="mb-3 text-sm font-semibold capitalize text-bone">{date === today ? "Bugün · " : ""}{formatDay(date)}</h2>
            <div className="space-y-2">
              {items.map((reservation) => (
                <AppointmentCard
                  key={reservation.id}
                  reservation={reservation}
                  serviceName={serviceNames.get(reservation.serviceId) ?? reservation.serviceId}
                  barberName={barberNames.get(reservation.barberId) ?? reservation.barberId}
                  passed={date < today || (date === today && timeToMinutes(reservation.time) <= minuteOfDay)}
                  busy={busy}
                  onMarkSeen={onMarkSeen}
                  onStatus={onStatus}
                />
              ))}
            </div>
          </section>
        ))}
        {!loading && filtered.length === 0 && (
          <p className="border border-dashed border-line px-5 py-10 text-center text-sm text-muted">
            {reservations.length ? "Bu filtrelere uyan randevu bulunamadı." : "Henüz randevu kaydı bulunmuyor."}
          </p>
        )}
      </div>
      {historyLimited && !onlyUnseen && (dateFilter === "all" || dateFilter === "past") && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border border-line bg-surface p-4">
          <p className="text-sm text-muted">Son 12 aydan eski görülen kayıtları da listeye ekleyebilirsiniz.</p>
          <button type="button" onClick={onLoadHistory} disabled={loading} className={actionClass + " border-line-2 text-bone hover:border-brass"}>Tüm geçmişi yükle</button>
        </div>
      )}
    </section>
  );
}

function CountButton({ label, count, onClick }: { label: string; count: number; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="border border-line bg-surface p-4 text-left transition-colors hover:border-brass/50 sm:p-5">
      <span className="block font-display text-3xl text-bone">{count}</span>
      <span className="mt-1 block text-sm text-muted">{label}</span>
    </button>
  );
}

function AppointmentCard({ reservation, serviceName, barberName, passed, busy, onMarkSeen, onStatus }: {
  reservation: Reservation;
  serviceName: string;
  barberName: string;
  passed: boolean;
  busy: string | null;
  onMarkSeen: ReservationsTabProps["onMarkSeen"];
  onStatus: ReservationsTabProps["onStatus"];
}) {
  const { status } = reservation;
  const unseen = !reservation.adminSeenAt;
  const appointmentLabel = reservation.name + " · " + formatDay(reservation.date) + " " + reservation.time + "–" + reservation.endTime;
  const messages = [
    { label: "İşletme bildirimi", sent: reservation.notificationEmailSentAt, error: reservation.notificationEmailError },
    { label: "İlk müşteri e-postası", sent: reservation.customerRequestEmailSentAt, error: reservation.customerRequestEmailError },
    { label: "Son durum e-postası", sent: reservation.customerStatusEmailSentAt, error: reservation.customerStatusEmailError },
  ].filter((message) => message.sent || message.error);

  return (
    <article className={"grid min-w-0 items-start gap-3 border bg-surface p-4 sm:grid-cols-[7.5rem_minmax(0,1fr)] lg:grid-cols-[7.5rem_minmax(0,1fr)_auto] " + (unseen ? "border-brass/50" : "border-line")}>
      <div className="flex items-center gap-3 text-brass sm:block sm:border sm:border-line sm:bg-ink/40 sm:p-3 sm:text-center">
        <p className="font-display text-xl">{reservation.time}–{reservation.endTime}</p>
        <p className="text-sm text-muted">{reservation.durationMinutes} dk</p>
      </div>
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="break-words font-semibold text-bone">{reservation.name}</h3>
          <span className={"px-2 py-1 text-xs " + statusColors[status]}>{statusLabels[status]}</span>
          {unseen && <span className="bg-brass/10 px-2 py-1 text-xs text-brass">Yeni</span>}
        </div>
        <p className="mt-1 text-sm text-muted">{serviceName} · {barberName}</p>
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-bone-2">
          <a href={"tel:" + reservation.phone.replace(/[^\d+]/g, "")} className="hover:text-brass">{reservation.phone}</a>
          {reservation.email && <a href={"mailto:" + reservation.email} className="break-all hover:text-brass">{reservation.email}</a>}
        </div>
        {reservation.note && <p className="mt-2 whitespace-pre-wrap break-words text-sm text-muted"><span className="text-bone-2">Müşteri notu</span> · {reservation.note}</p>}
        {messages.length > 0 && (
          <details className="mt-2 text-sm text-muted">
            <summary className="w-fit cursor-pointer hover:text-brass">
              {messages.some((message) => message.error) ? <span className="text-amber-200">E-posta gönderim hatası</span> : "E-posta bildirimleri"}
            </summary>
            <ul className="mt-2 space-y-1 break-words">
              {messages.map((message) => (
                <li key={message.label}>
                  {message.label} · {message.error ? <span className="text-amber-200">{message.error}</span> : <span className="text-emerald-200">Gönderildi</span>}
                </li>
              ))}
            </ul>
          </details>
        )}
      </div>
      <div className="flex flex-wrap gap-2 sm:col-start-2 lg:col-start-auto lg:justify-end">
        {unseen && (
          <button type="button" disabled={busy !== null} onClick={() => onMarkSeen([reservation.id])} className={actionClass + " border-line-2 text-bone hover:border-brass"}>
            Görüldü
          </button>
        )}
        {status === "pending" && (
          <button type="button" disabled={busy !== null} onClick={() => onStatus(reservation, "confirmed")} className={actionClass + " border-emerald-500/30 text-emerald-200 hover:bg-emerald-500/10"}>
            Onayla
          </button>
        )}
        {status === "cancelled" && !passed && (
          <button
            type="button"
            disabled={busy !== null}
            onClick={() => { if (window.confirm(appointmentLabel + "\n\nRandevu onaylı olarak yeniden açılsın mı?")) onStatus(reservation, "confirmed"); }}
            className={actionClass + " border-line-2 text-bone hover:border-brass"}
          >
            Yeniden aç
          </button>
        )}
        {status !== "cancelled" && (
          <button
            type="button"
            disabled={busy !== null}
            onClick={() => { if (window.confirm(appointmentLabel + "\n\nRandevu iptal edilsin mi?")) onStatus(reservation, "cancelled"); }}
            className={actionClass + " border-rose-500/30 text-rose-200 hover:bg-rose-500/10"}
          >
            İptal et
          </button>
        )}
        {busy === reservation.id && <span role="status" className="self-center text-sm text-muted">İşleniyor…</span>}
      </div>
    </article>
  );
}
