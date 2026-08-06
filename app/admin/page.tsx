"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { SERVICES, BARBERS } from "@/lib/data";
import { EASE } from "@/lib/motion";

interface AdminReservation {
  id: string;
  serviceId: string;
  barberId: string;
  date: string;
  time: string;
  name: string;
  phone: string;
  note: string;
  createdAt: string;
  status: string;
}

const serviceName = (id: string) => SERVICES.find((s) => s.id === id)?.name ?? id;
const barberName = (id: string) => BARBERS.find((b) => b.id === id)?.bookingName ?? id;
const barberColor = (id: string) => BARBERS.find((b) => b.id === id)?.accent ?? "#c6a464";

function getToday() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Istanbul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function formatDay(date: string) {
  return new Date(date + "T00:00:00").toLocaleDateString("tr-TR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}

function relativeTime(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const min = Math.round(diff / 60000);
  if (min < 1) return "az önce";
  if (min < 60) return `${min} dk önce`;
  const h = Math.round(min / 60);
  if (h < 24) return `${h} sa önce`;
  return `${Math.round(h / 24)} gün önce`;
}

export default function AdminPage() {
  const [authed, setAuthed] = useState<boolean | null>(null);
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);

  const [reservations, setReservations] = useState<AdminReservation[]>([]);
  const [loading, setLoading] = useState(false);

  const [query, setQuery] = useState("");
  const [barberFilter, setBarberFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState<"upcoming" | "today" | "all">("upcoming");

  const today = useMemo(() => getToday(), []);

  async function load() {
    setLoading(true);
    try {
      const res = await fetch("/api/reservations", { cache: "no-store" });
      if (res.status === 401) {
        setAuthed(false);
        return;
      }
      const data = await res.json();
      setReservations(data.reservations ?? []);
      setAuthed(true);
    } catch {
      setAuthed(false);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    void fetch("/api/reservations", { cache: "no-store" })
      .then(async (res) => {
        const data = res.ok ? await res.json() : { reservations: [] };
        if (!active) return;
        if (res.status === 401) {
          setAuthed(false);
          return;
        }
        setReservations(data.reservations ?? []);
        setAuthed(res.ok);
      })
      .catch(() => {
        if (active) setAuthed(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function login(e: React.FormEvent) {
    e.preventDefault();
    setLoggingIn(true);
    setLoginError("");
    const res = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    setLoggingIn(false);
    if (res.ok) {
      setPassword("");
      load();
    } else {
      const data = await res.json().catch(() => ({}));
      setLoginError(data.error || "Giriş başarısız");
    }
  }

  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" });
    setAuthed(false);
    setReservations([]);
  }

  async function remove(id: string) {
    if (!confirm("Bu randevuyu silmek istediğinize emin misiniz?")) return;
    const res = await fetch(`/api/reservations/${id}`, { method: "DELETE" });
    if (res.ok) setReservations((r) => r.filter((x) => x.id !== id));
  }

  const stats = useMemo(() => {
    const total = reservations.length;
    const todayCount = reservations.filter((r) => r.date === today).length;
    const upcoming = reservations.filter((r) => r.date >= today).length;
    return { total, todayCount, upcoming };
  }, [reservations, today]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return reservations.filter((r) => {
      if (barberFilter !== "all" && r.barberId !== barberFilter) return false;
      if (dateFilter === "today" && r.date !== today) return false;
      if (dateFilter === "upcoming" && r.date < today) return false;
      if (q && !`${r.name} ${r.phone}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [reservations, query, barberFilter, dateFilter, today]);

  const grouped = useMemo(() => {
    const map = new Map<string, AdminReservation[]>();
    for (const r of filtered) {
      const arr = map.get(r.date) ?? [];
      arr.push(r);
      map.set(r.date, arr);
    }
    return [...map.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [filtered]);

  /* ---------- Loading splash ---------- */
  if (authed === null) {
    return (
      <main id="main-content" className="grid min-h-screen place-items-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-line border-t-brass" />
      </main>
    );
  }

  /* ---------- Login ---------- */
  if (!authed) {
    return (
      <main id="main-content" className="grid min-h-screen place-items-center px-6">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: EASE }}
          className="w-full max-w-sm"
        >
          <div className="mb-8 flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-lg border border-brass/40 text-brass">
              <span className="font-display text-sm font-semibold italic">Z</span>
            </span>
            <span className="text-sm font-semibold tracking-[0.32em] text-bone">
              STUDIO ZENIT · PANEL
            </span>
          </div>

          <h1 className="font-display text-2xl font-semibold text-bone">Personel Girişi</h1>
          <p className="mt-2 text-sm text-muted">
            Randevuları görüntülemek için şifrenizi girin.
          </p>

          <form onSubmit={login} className="mt-7">
            <label
              htmlFor="admin-password"
              className="mb-2 block text-xs font-medium uppercase tracking-wider text-faint"
            >
              Şifre
            </label>
            <input
              id="admin-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              autoComplete="current-password"
              required
              autoFocus
              className="input"
            />
            {loginError && <p className="mt-2 text-xs text-rose-400">{loginError}</p>}
            <button
              type="submit"
              disabled={loggingIn}
              className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brass px-6 py-3 text-sm font-semibold text-ink transition-colors hover:bg-brass-2 disabled:opacity-70"
            >
              {loggingIn && <span className="h-4 w-4 animate-spin rounded-full border-2 border-ink/30 border-t-ink" />}
              {loggingIn ? "Giriş yapılıyor…" : "Giriş Yap"}
            </button>
          </form>

          <Link href="/" className="mt-6 inline-block text-xs text-faint transition-colors hover:text-brass">
            ← Siteye dön
          </Link>
        </motion.div>
      </main>
    );
  }

  /* ---------- Dashboard ---------- */
  return (
    <main id="main-content" className="min-h-screen">
      <header className="sticky top-0 z-10 border-b border-line bg-ink/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-lg border border-brass/40 text-brass">
              <span className="font-display text-sm font-semibold italic">Z</span>
            </span>
            <div>
              <div className="text-sm font-semibold tracking-[0.16em] text-bone">STUDIO ZENIT PANEL</div>
              <div className="text-[0.7rem] text-faint">Randevu Yönetimi</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={load}
              className="grid h-10 w-10 place-items-center rounded-lg border border-line text-muted transition-colors hover:border-brass/40 hover:text-brass"
              aria-label="Randevuları yenile"
            >
              <svg viewBox="0 0 16 16" className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} fill="none" stroke="currentColor" strokeWidth={1.5}>
                <path d="M13.5 8a5.5 5.5 0 1 1-1.6-3.9M13.5 2v3h-3" />
              </svg>
            </button>
            <button
              type="button"
              onClick={logout}
              className="rounded-lg border border-line px-4 py-2.5 text-sm font-medium text-muted transition-colors hover:border-brass/40 hover:text-brass"
            >
              Çıkış
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-5xl px-6 py-10">
        {/* Stats */}
        <div className="grid grid-cols-3 gap-3 sm:gap-4">
          {[
            { label: "Bugün", value: stats.todayCount },
            { label: "Yaklaşan", value: stats.upcoming },
            { label: "Toplam", value: stats.total },
          ].map((s) => (
            <div key={s.label} className="rounded-2xl border border-line bg-surface p-5">
              <div className="font-display text-3xl font-semibold text-bone">{s.value}</div>
              <div className="mt-1 text-xs uppercase tracking-wider text-faint">{s.label}</div>
            </div>
          ))}
        </div>

        {/* Filters */}
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <label htmlFor="reservation-search" className="sr-only">
              İsim veya telefonla randevu ara
            </label>
            <svg viewBox="0 0 16 16" className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" fill="none" stroke="currentColor" strokeWidth={1.5}>
              <circle cx="7" cy="7" r="5" />
              <path d="M11 11l3 3" />
            </svg>
            <input
              id="reservation-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="İsim veya telefon ara…"
              className="input !pl-10"
            />
          </div>
          <label htmlFor="barber-filter" className="sr-only">
            Berbere göre filtrele
          </label>
          <select
            id="barber-filter"
            value={barberFilter}
            onChange={(e) => setBarberFilter(e.target.value)}
            className="input sm:w-56"
          >
            <option value="all">Tüm berberler</option>
            {BARBERS.map((b) => (
              <option key={b.id} value={b.id}>{b.name}</option>
            ))}
          </select>
          <div className="flex rounded-xl border border-line p-1">
            {([
              { k: "upcoming", l: "Yaklaşan" },
              { k: "today", l: "Bugün" },
              { k: "all", l: "Tümü" },
            ] as const).map((opt) => (
              <button
                type="button"
                key={opt.k}
                onClick={() => setDateFilter(opt.k)}
                className={`rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                  dateFilter === opt.k ? "bg-brass text-ink" : "text-muted hover:text-bone"
                }`}
              >
                {opt.l}
              </button>
            ))}
          </div>
        </div>

        {/* List */}
        <div className="mt-8">
          {filtered.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-line py-20 text-center">
              <div className="mx-auto grid h-12 w-12 place-items-center rounded-full border border-line text-faint">
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={1.3}>
                  <rect x="3" y="5" width="18" height="16" rx="2" />
                  <path d="M3 9h18M8 3v4M16 3v4" />
                </svg>
              </div>
              <p className="mt-4 text-sm text-muted">
                {loading ? "Yükleniyor…" : "Bu filtrede randevu yok."}
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-8">
              {grouped.map(([date, items]) => (
                <div key={date}>
                  <div className="mb-3 flex items-center gap-3">
                    <h2 className="text-sm font-semibold text-bone">
                      {formatDay(date)}
                      {date === today && (
                        <span className="ml-2 rounded-full bg-brass/15 px-2 py-0.5 text-[0.65rem] font-medium text-brass">
                          Bugün
                        </span>
                      )}
                    </h2>
                    <span className="h-px flex-1 bg-line" />
                    <span className="text-xs text-faint">{items.length} randevu</span>
                  </div>

                  <div className="flex flex-col gap-2.5">
                    <AnimatePresence initial={false}>
                      {items.map((r) => (
                        <motion.div
                          key={r.id}
                          layout
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, height: 0, marginBottom: 0 }}
                          transition={{ duration: 0.25, ease: EASE }}
                          className="group flex items-stretch gap-4 rounded-2xl border border-line bg-surface p-4 transition-colors hover:border-line-2 sm:p-5"
                        >
                          {/* Time block */}
                          <div className="flex w-16 shrink-0 flex-col items-center justify-center rounded-xl border border-line bg-ink/40">
                            <span className="font-display text-lg font-semibold text-brass">{r.time}</span>
                          </div>

                          {/* Details */}
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                              <span className="font-semibold text-bone">{r.name}</span>
                              <span
                                className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[0.7rem]"
                                style={{ background: `${barberColor(r.barberId)}1a`, color: barberColor(r.barberId) }}
                              >
                                {barberName(r.barberId)}
                              </span>
                            </div>
                            <div className="mt-1 text-sm text-muted">{serviceName(r.serviceId)}</div>
                            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-faint">
                              <a href={`tel:${r.phone.replace(/\s/g, "")}`} className="inline-flex items-center gap-1.5 transition-colors hover:text-brass">
                                <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth={1.4}>
                                  <path d="M3 3h3l1 4-2 1a8 8 0 0 0 4 4l1-2 4 1v3a1 1 0 0 1-1 1A12 12 0 0 1 2 4a1 1 0 0 1 1-1Z" />
                                </svg>
                                {r.phone}
                              </a>
                              <span>{relativeTime(r.createdAt)} oluşturuldu</span>
                            </div>
                            {r.note && (
                              <div className="mt-2 rounded-lg border border-line bg-ink/30 px-3 py-2 text-xs text-muted">
                                <span className="text-faint">Not:</span> {r.note}
                              </div>
                            )}
                          </div>

                          {/* Actions */}
                          <button
                            type="button"
                            onClick={() => remove(r.id)}
                            aria-label={`${r.name} adlı müşterinin randevusunu sil`}
                            className="grid h-9 w-9 shrink-0 place-items-center self-start rounded-lg border border-line text-faint opacity-100 transition-all duration-200 hover:border-rose-500/40 hover:text-rose-400 md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100"
                          >
                            <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={1.4}>
                              <path d="M3 4h10M6 4V3h4v1M5 4l.5 9h5L11 4" />
                            </svg>
                          </button>
                        </motion.div>
                      ))}
                    </AnimatePresence>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
