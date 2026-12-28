"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import type { Barber, DayKey, Reservation, ScheduleClosure, Service, SiteSettings, WorkingDay, WorkingHours } from "@/types";
import { EASE } from "@/lib/motion";
import { currentIstanbulDateTime, isDateString, isOnlineBookable } from "@/lib/server/schedule";
import ReservationsTab from "./ReservationsTab";

type Tab = "reservations" | "services" | "schedule" | "team" | "site";
interface Capabilities { emailTransportConfigured: boolean; siteUrlConfigured: boolean; adminPasswordStrong: boolean; }
const DAYS: Array<[DayKey, string]> = [["monday", "Pazartesi"], ["tuesday", "Salı"], ["wednesday", "Çarşamba"], ["thursday", "Perşembe"], ["friday", "Cuma"], ["saturday", "Cumartesi"], ["sunday", "Pazar"]];
const SERVICE_ICONS = [["scissors", "Makas"], ["razor", "Ustura"], ["combo", "Saç + Sakal"], ["brow", "Kaş"], ["dryer", "Fön"], ["face", "Cilt / Yüz"], ["pin", "Yerinde Hizmet"], ["hand", "El / Manikür"], ["care", "Bakım"], ["hair", "Saç Bakımı"], ["mask", "Maske"], ["zenit", "Zenit / Premium"], ["crown", "VIP"], ["spark", "Yeni / Parıltı"]] as const;

function getToday() { return currentIstanbulDateTime().date; }
function formatDay(date: string) { return new Date(`${date}T12:00:00`).toLocaleDateString("tr-TR", { weekday: "long", day: "numeric", month: "long", year: "numeric" }); }
function dayKeyForDate(date: string): DayKey { const keys: DayKey[] = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"]; return keys[new Date(`${date}T12:00:00Z`).getUTCDay()]; }
function toMinutes(time: string) { const [h, m] = time.split(":").map(Number); return h * 60 + m; }
function toTime(value: number) { return `${String(Math.floor(value / 60)).padStart(2, "0")}:${String(value % 60).padStart(2, "0")}`; }
function generateSlots(day: WorkingDay, interval: number) { if (!day.enabled) return []; const out: string[] = []; for (let v = toMinutes(day.open); v < toMinutes(day.close); v += interval)out.push(toTime(v)); return out; }
function overlaps(a1: string, a2: string, b1: string, b2: string) { return toMinutes(a1) < toMinutes(b2) && toMinutes(b1) < toMinutes(a2); }
function closureMatches(c: ScheduleClosure, time: string, interval: number) { const end = toTime(toMinutes(time) + interval); if (c.type === "day") return true; if (c.type === "slots") return c.slots.some(slot => overlaps(time, end, slot, toTime(toMinutes(slot) + interval))); return overlaps(time, end, c.start, c.end); }
function isoDate(date: Date) { return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-${String(date.getUTCDate()).padStart(2, "0")}`; }
function monthTitle(value: string) { return new Date(`${value.slice(0, 7)}-01T12:00:00Z`).toLocaleDateString("tr-TR", { timeZone: "Europe/Istanbul", month: "long", year: "numeric" }); }
function shiftMonth(value: string, delta: number) { const [year, month] = value.slice(0, 7).split("-").map(Number); return isoDate(new Date(Date.UTC(year, month - 1 + delta, 1))); }
function monthCells(value: string) { const [year, month] = value.slice(0, 7).split("-").map(Number); const first = new Date(Date.UTC(year, month - 1, 1)); const mondayOffset = (first.getUTCDay() + 6) % 7; const start = new Date(Date.UTC(year, month - 1, 1 - mondayOffset)); return Array.from({ length: 42 }, (_, index) => { const day = new Date(start); day.setUTCDate(start.getUTCDate() + index); return isoDate(day); }); }
function cloneHours(hours: WorkingHours): WorkingHours { return Object.fromEntries(DAYS.map(([key]) => [key, { ...hours[key] }])) as WorkingHours; }
function effectiveDay(settings: SiteSettings, target: string, date: string): WorkingDay { const business = settings.workingHours[dayKeyForDate(date)]; if (target === "business") return business; const barber = settings.barbers.find(b => b.id === target); if (!barber || barber.scheduleMode !== "custom") return business; const staff = barber.workingHours[dayKeyForDate(date)]; if (!business.enabled || !staff.enabled) return { enabled: false, open: business.open, close: business.close }; const open = Math.max(toMinutes(business.open), toMinutes(staff.open)); const close = Math.min(toMinutes(business.close), toMinutes(staff.close)); return close > open ? { enabled: true, open: toTime(open), close: toTime(close) } : { enabled: false, open: business.open, close: business.close }; }
function applicableClosures(settings: SiteSettings, target: string, date: string) { return settings.closures.filter(c => c.date === date && (target === "business" ? c.scope === "business" : c.scope === "business" || c.barberId === target)); }
function slugify(value: string) { return value.toLocaleLowerCase("tr-TR").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ı/g, "i").replace(/ğ/g, "g").replace(/ü/g, "u").replace(/ş/g, "s").replace(/ö/g, "o").replace(/ç/g, "c").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40); }

type SettingsSection = Exclude<keyof SiteSettings, "closures" | "slotIntervalMinutes">;
type SaveSection = (section: SettingsSection, value: unknown) => Promise<boolean>;
type Flash = { type: "ok" | "error"; text: string };

const tabs: Array<[Tab, string]> = [
  ["reservations", "Randevular"],
  ["services", "Hizmetler"],
  ["schedule", "Çalışma Takvimi"],
  ["team", "Ekip"],
  ["site", "İletişim ve Bildirimler"],
];

function settingsError(data: { error?: string; conflicts?: Array<Pick<Reservation, "date" | "time" | "name">> }, fallback: string) {
  const message = data.error || fallback;
  if (!data.conflicts?.length) return message;
  const examples = data.conflicts.slice(0, 3).map((item) => [formatDay(item.date), item.time, item.name].join(" · "));
  return [message, ...examples].join("\n");
}

export default function AdminPage() {
  const [authed, setAuthed] = useState<boolean | null>(null);
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [reservationsReady, setReservationsReady] = useState(false);
  const [reservationLoadError, setReservationLoadError] = useState("");
  const [busyReservation, setBusyReservation] = useState<string | null>(null);
  const [historyLimited, setHistoryLimited] = useState(false);
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [savingSettings, setSavingSettings] = useState(false);
  const [capabilities, setCapabilities] = useState<Capabilities>({ emailTransportConfigured: false, siteUrlConfigured: false, adminPasswordStrong: false });
  const [panelLoadError, setPanelLoadError] = useState("");
  const [loading, setLoading] = useState(false);
  const [flash, setFlash] = useState<Flash | null>(null);
  const [tab, setTab] = useState<Tab>("reservations");
  const historyAll = useRef(false);
  const reservationRequest = useRef<AbortController | null>(null);
  const settingsRequest = useRef<AbortController | null>(null);

  const refreshReservations = useCallback(async () => {
    reservationRequest.current?.abort();
    const controller = new AbortController();
    reservationRequest.current = controller;
    try {
      const url = historyAll.current ? "/api/reservations?history=all" : "/api/reservations";
      const response = await fetch(url, { cache: "no-store", signal: controller.signal });
      if (controller.signal.aborted) return;
      if (response.status === 401) {
        setAuthed(false);
        return;
      }
      if (!response.ok) throw new Error("Randevu listesi yüklenemedi.");
      const data: { reservations: Reservation[]; historyLimited: boolean } = await response.json();
      if (controller.signal.aborted) return;
      if (!Array.isArray(data.reservations)) throw new Error("Randevu listesi okunamadı.");
      setReservations(data.reservations);
      setHistoryLimited(data.historyLimited);
      setReservationLoadError("");
      setReservationsReady(true);
    } catch {
      if (!controller.signal.aborted) setReservationLoadError("Randevu listesi güncellenemedi. Yenile düğmesiyle tekrar deneyebilirsiniz.");
    }
  }, []);

  const loadPanel = useCallback(async () => {
    settingsRequest.current?.abort();
    const controller = new AbortController();
    settingsRequest.current = controller;
    try {
      const response = await fetch("/api/admin/settings", { cache: "no-store", signal: controller.signal });
      if (controller.signal.aborted) return;
      if (response.status === 401) {
        setAuthed(false);
        setPanelLoadError("");
        return;
      }
      if (!response.ok) throw new Error("Panel ayarları yüklenemedi.");
      const data: { settings: SiteSettings; capabilities: Capabilities } = await response.json();
      if (controller.signal.aborted) return;
      if (!data.settings || !data.capabilities) throw new Error("Panel ayarları okunamadı.");
      setSettings(data.settings);
      setCapabilities(data.capabilities);
      setPanelLoadError("");
      setAuthed(true);
      await refreshReservations();
    } catch {
      if (!controller.signal.aborted) setPanelLoadError("Panel ayarları yüklenemedi. Bağlantınızı kontrol edip tekrar deneyin.");
    }
  }, [refreshReservations]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadPanel();
    }, 0);

    return () => {
      window.clearTimeout(timer);
      settingsRequest.current?.abort();
      reservationRequest.current?.abort();
    };
}, [loadPanel]);

  useEffect(() => {
    if (!authed) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") void refreshReservations();
    }, 30_000);
    const onVisible = () => { if (document.visibilityState === "visible") void refreshReservations(); };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [authed, refreshReservations]);

  useEffect(() => {
    if (flash?.type !== "ok") return;
    const timer = window.setTimeout(() => setFlash(null), 4500);
    return () => window.clearTimeout(timer);
  }, [flash]);

  function notify(type: Flash["type"], text: string) {
    setFlash({ type, text });
  }

  async function login(event: React.FormEvent) {
    event.preventDefault();
    setLoggingIn(true);
    setLoginError("");
    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        setLoginError(data.error || "Giriş başarısız.");
        return;
      }
      setPassword("");
      setAuthed(null);
      setSettings(null);
      setReservations([]);
      setReservationsReady(false);
      setReservationLoadError("");
      setHistoryLimited(false);
      historyAll.current = false;
      setFlash(null);
      setTab("reservations");
      await loadPanel();
    } catch {
      setLoginError("Bağlantı kurulamadı. Lütfen tekrar deneyin.");
    } finally {
      setLoggingIn(false);
    }
  }

  async function logout() {
    try {
      const response = await fetch("/api/admin/logout", { method: "POST" });
      if (!response.ok) throw new Error("Oturum kapatılamadı.");
      settingsRequest.current?.abort();
      reservationRequest.current?.abort();
      setAuthed(false);
      setSettings(null);
      setReservations([]);
      setFlash(null);
      setPanelLoadError("");
    } catch {
      notify("error", "Oturum kapatılamadı. Tekrar deneyin.");
    }
  }

  async function refreshPanel(full = false) {
    setLoading(true);
    try {
      await (full ? loadPanel() : refreshReservations());
    } finally {
      setLoading(false);
    }
  }

  const saveSection: SaveSection = async (section, value) => {
    if (savingSettings) return false;
    setSavingSettings(true);
    try {
      const response = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ section, value }),
      });
      if (response.status === 401) {
        setAuthed(false);
        return false;
      }
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        notify("error", settingsError(data, "Ayarlar kaydedilemedi."));
        if (response.status === 409) await refreshReservations();
        return false;
      }
      const saved: SiteSettings = data.settings;
      if (!saved) throw new Error("Güncel ayarlar alınamadı.");
      setSettings((current) => current ? { ...current, [section]: saved[section] } : saved);
      if (data.capabilities) setCapabilities(data.capabilities);
      notify("ok", "Değişiklikler kaydedildi.");
      return true;
    } catch {
      notify("error", "Ayarlar kaydedilemedi. Bağlantınızı kontrol edip tekrar deneyin.");
      return false;
    } finally {
      setSavingSettings(false);
    }
  };

  async function updateReservation(reservation: Reservation, status: "confirmed" | "cancelled") {
    if (busyReservation) return;
    setBusyReservation(reservation.id);
    try {
      const response = await fetch("/api/reservations/" + encodeURIComponent(reservation.id), {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, expectedStatus: reservation.status }),
      });
      if (response.status === 401) {
        setAuthed(false);
        return;
      }
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        notify("error", data.error || "Randevu durumu güncellenemedi.");
      } else {
        reservationRequest.current?.abort();
        setReservations((rows) => rows.map((item) => item.id === reservation.id ? data.reservation : item));
        notify("ok", status === "cancelled" ? "Randevu iptal edildi." : "Randevu onaylandı.");
      }
    } catch {
      notify("error", "İşlemin sonucu alınamadı. Güncel randevu durumu yükleniyor.");
    } finally {
      await refreshReservations();
      setBusyReservation(null);
    }
  }

  async function markSeen(ids: string[]) {
    if (busyReservation || !ids.length) return;
    setBusyReservation("seen");
    let marked = 0;
    try {
      for (let start = 0; start < ids.length; start += 200) {
        const batch = ids.slice(start, start + 200);
        const response = await fetch("/api/admin/reservations/seen", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ids: batch }),
        });
        if (response.status === 401) {
          setAuthed(false);
          return;
        }
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.error || "Randevular görüldü olarak işaretlenemedi.");
        const batchIds = new Set(batch);
        reservationRequest.current?.abort();
        setReservations((rows) => rows.map((item) =>
          batchIds.has(item.id) && !item.adminSeenAt ? { ...item, adminSeenAt: data.seenAt } : item,
        ));
        marked += Number(data.affected) || 0;
      }
      notify("ok", marked ? marked + " randevu görüldü olarak işaretlendi." : "Seçili randevular zaten görülmüş.");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Görüldü işlemi tamamlanamadı.";
      notify("error", marked ? marked + " randevu işaretlendi. " + message : message);
    } finally {
      await refreshReservations();
      setBusyReservation(null);
    }
  }

  if (!settings && panelLoadError) {
    return (
      <main id="main-content" className="grid min-h-screen place-items-center px-6">
        <div className="max-w-sm text-center">
          <h1 className="font-display text-3xl text-bone">Yönetim paneli</h1>
          <p role="alert" className="mt-3 text-sm text-muted">{panelLoadError}</p>
          <button type="button" onClick={() => void refreshPanel(true)} disabled={loading} className="mt-5 border border-brass/50 px-4 py-3 text-sm text-brass disabled:opacity-50">
            {loading ? "Yükleniyor…" : "Tekrar dene"}
          </button>
        </div>
      </main>
    );
  }
  if (authed === null) return <main id="main-content" className="grid min-h-screen place-items-center text-muted" role="status">Panel yükleniyor…</main>;
  if (!authed) return <Login password={password} setPassword={setPassword} login={login} loginError={loginError} loggingIn={loggingIn} />;
  if (!settings) return null;

  const { date: today, minutes: minuteOfDay } = currentIstanbulDateTime();
  const unseenCount = reservations.filter((item) => !item.adminSeenAt).length;
  const loadError = panelLoadError || reservationLoadError;

  return (
    <main id="main-content" className="min-h-screen bg-ink">
      <header className="sticky top-0 z-30 border-b border-line bg-ink/92 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <span aria-hidden="true" className="grid h-9 w-9 shrink-0 place-items-center border border-brass/40 font-display italic text-brass">Z</span>
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold tracking-wider text-bone">Studio Zenit</div>
              <div className="text-xs text-muted">Yönetim paneli</div>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button type="button" onClick={() => void refreshPanel(true)} disabled={loading || savingSettings || busyReservation !== null} className="min-h-10 border border-line px-3 text-sm text-bone hover:border-brass/40 disabled:opacity-50">
              {loading ? "Yenileniyor…" : "Yenile"}
            </button>
            <Link href="/" className="hidden border border-line px-3 py-2.5 text-sm text-muted hover:text-brass sm:inline-flex">Site</Link>
            <button type="button" onClick={() => void logout()} disabled={loading || savingSettings || busyReservation !== null} className="min-h-10 border border-line px-3 text-sm text-muted hover:text-brass disabled:opacity-50">Çıkış</button>
          </div>
        </div>
        <div className="mx-auto max-w-7xl overflow-x-auto px-4 sm:px-6">
          <nav className="flex min-w-max gap-5" aria-label="Panel bölümleri">
            {tabs.map(([key, label]) => (
              <button type="button" key={key} onClick={() => setTab(key)} aria-current={tab === key ? "page" : undefined} className={"border-b-2 py-3 text-sm font-semibold " + (tab === key ? "border-brass text-bone" : "border-transparent text-muted hover:text-bone")}>
                {label}
                {key === "reservations" && unseenCount > 0 && <span className="ml-2 inline-grid min-w-5 place-items-center rounded-full bg-brass px-1.5 text-xs text-ink" aria-label={unseenCount + " görülmemiş randevu"}>{unseenCount > 99 ? "99+" : unseenCount}</span>}
              </button>
            ))}
          </nav>
        </div>
      </header>

      {flash && (
        <div role={flash.type === "error" ? "alert" : "status"} className={"fixed inset-x-4 top-28 z-50 flex max-w-md items-start gap-3 border px-4 py-3 text-sm shadow-2xl sm:left-auto " + (flash.type === "ok" ? "border-emerald-500/40 bg-ink text-emerald-200" : "border-rose-500/40 bg-ink text-rose-200")}>
          <p className="min-w-0 flex-1 whitespace-pre-wrap break-words">{flash.text}</p>
          <button type="button" className="shrink-0 text-sm underline underline-offset-2" onClick={() => setFlash(null)}>Kapat</button>
        </div>
      )}

      <div className="mx-auto max-w-7xl px-4 py-7 sm:px-6 sm:py-10">
        {loadError && <p role="alert" className="mb-5 border border-amber-500/35 bg-amber-500/5 p-4 text-sm text-amber-200">{loadError}</p>}
        {tab === "reservations" && (reservationsReady || !reservationLoadError) && (
          <ReservationsTab
            reservations={reservations}
            settings={settings}
            today={today}
            minuteOfDay={minuteOfDay}
            busy={busyReservation}
            loading={loading || !reservationsReady}
            historyLimited={historyLimited}
            onStatus={updateReservation}
            onMarkSeen={markSeen}
            onLoadHistory={() => { historyAll.current = true; void refreshPanel(); }}
          />
        )}
        <fieldset disabled={savingSettings} className="min-w-0">
          {tab === "services" && <ServicesTab settings={settings} setSettings={setSettings} save={saveSection} reservations={reservations} />}
          {tab === "schedule" && <ScheduleTab settings={settings} setSettings={setSettings} reservations={reservations} save={saveSection} notify={notify} onRefreshReservations={refreshReservations} onClosuresChange={(closures) => setSettings((current) => current && { ...current, closures })} />}
          {tab === "team" && <TeamTab settings={settings} setSettings={setSettings} save={saveSection} reservations={reservations} />}
          {tab === "site" && <SiteTab settings={settings} setSettings={setSettings} save={saveSection} capabilities={capabilities} />}
        </fieldset>
      </div>
    </main>
  );
}

function Login({ password, setPassword, login, loginError, loggingIn }: { password: string; setPassword: (v: string) => void; login: (e: React.FormEvent) => void; loginError: string; loggingIn: boolean }) { return <main id="main-content" className="grid min-h-screen place-items-center px-6"><motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .6, ease: EASE }} className="w-full max-w-sm"><div className="mb-8 flex items-center gap-2.5"><span className="grid h-9 w-9 place-items-center border border-brass/40 text-brass"><span className="font-display text-sm font-semibold italic">Z</span></span><span className="text-sm font-semibold tracking-[0.32em] text-bone">STUDIO ZENIT · PANEL</span></div><h1 className="font-display text-3xl font-semibold text-bone">Yönetim Paneli</h1><p className="mt-2 text-sm text-muted">Studio Zenit randevu ve işletme ayarlarını yönetmek için giriş yapın.</p><form onSubmit={login} className="mt-7"><label className="mb-2 block text-xs font-medium uppercase tracking-wider text-faint" htmlFor="admin-password">Şifre</label><input id="admin-password" type="password" value={password} onChange={e => setPassword(e.target.value)} autoComplete="current-password" required autoFocus className="input" />{loginError && <p className="mt-2 text-xs text-rose-400">{loginError}</p>}<button disabled={loggingIn} className="mt-5 inline-flex w-full items-center justify-center bg-brass px-6 py-3 text-sm font-semibold text-ink disabled:opacity-70">{loggingIn ? "Giriş yapılıyor…" : "Giriş Yap"}</button></form><Link href="/" className="mt-6 inline-block text-xs text-faint hover:text-brass">← Siteye dön</Link></motion.div></main> }

function ServicesTab({ settings, setSettings, save, reservations }: { settings: SiteSettings; setSettings: (s: SiteSettings) => void; save: SaveSection; reservations: Reservation[] }) {
  const active = settings.services.filter(s => !s.archived).sort((a, b) => a.sortOrder - b.sortOrder); const archived = settings.services.filter(s => s.archived).sort((a, b) => a.sortOrder - b.sortOrder); const uncovered = active.filter(s => isOnlineBookable(s) && !settings.barbers.some(b => b.active && !b.archived && b.serviceIds.includes(s.id)));
  function patch(id: string, fn: (service: Service) => Service) { setSettings({ ...settings, services: settings.services.map(s => s.id === id ? fn(s) : s) }); }
  async function persist(services: Service[]) { return save("services", services); }
  function addService() { const id = `hizmet-${Date.now().toString(36)}`; const next: Service = { id, name: "Yeni Hizmet", description: "", price: null, priceLabel: "", active: false, bookable: false, status: "active", featured: false, sortOrder: Math.max(0, ...settings.services.map(s => s.sortOrder)) + 10, icon: "scissors", durationMinutes: 30, archived: false }; setSettings({ ...settings, services: [...settings.services, next] }); }
  async function archiveService(service: Service) { const future = reservations.filter(r => r.serviceId === service.id && r.status !== "cancelled" && r.date >= getToday()); if (future.length) { alert(`${service.name} için ${future.length} ileri tarihli aktif randevu bulunuyor. Önce bu randevuları onaylayın/iptal edin veya müşterilerle planlayın; hizmet şimdilik kaldırılamaz.`); return; } const count = reservations.filter(r => r.serviceId === service.id).length; if (!confirm(`${service.name} siteden kaldırılsın mı?${count ? ` ${count} geçmiş randevu kaydı korunacak.` : ""}`)) return; await persist(settings.services.map(s => s.id === service.id ? { ...s, archived: true, active: false, bookable: false } : s)); }
  async function restoreService(service: Service) { await persist(settings.services.map(s => s.id === service.id ? { ...s, archived: false, active: true } : s)); }
  return <><div className="flex flex-wrap items-end justify-between gap-5"><PanelHeading eyebrow="Hizmetler / Fiyat Yönetimi" title="Tarifeyi kodsuz yönetin" description="Fiyat, süre, açıklama, sıralama ve randevu durumunu değiştirin. Kaldırılan hizmetler arşivlenir; geçmiş randevular bozulmaz." /><div className="flex gap-2"><button onClick={addService} className="border border-line-2 px-4 py-3 text-xs font-bold uppercase tracking-wider text-bone hover:border-brass hover:text-brass">+ Hizmet ekle</button><button onClick={() => void save("services", settings.services)} className="bg-brass px-4 py-3 text-xs font-bold uppercase tracking-wider text-ink">Tümünü kaydet</button></div></div>
    {uncovered.length > 0 && <div className="mt-6 border border-amber-500/25 bg-amber-500/[.05] p-4 text-sm leading-6 text-amber-200"><strong>Personel ataması bekleyen randevu hizmetleri:</strong> {uncovered.map(s => s.name).join(", ")}. Müşterinin personel seçebilmesi için Ekip sekmesinden bu hizmetleri gerçek hizmet veren kişilere atayın.</div>}
    <div className="mt-8 grid gap-4 xl:grid-cols-2">{active.map(service => <article key={service.id} className={`border bg-surface p-5 ${service.featured ? "border-brass/40" : "border-line"}`}><div className="flex items-start justify-between gap-4"><div><p className="text-[.58rem] font-bold uppercase tracking-wider text-faint">{service.id}</p><h3 className="mt-1 font-display text-2xl text-bone">{service.name}</h3></div><button onClick={() => void archiveService(service)} className="border border-rose-500/25 px-3 py-2 text-xs text-rose-300 hover:bg-rose-500/[.06]">Hizmeti kaldır</button></div><div className="mt-5 grid gap-4 sm:grid-cols-2"><AdminField label="Hizmet adı"><input className="input" value={service.name} onChange={e => patch(service.id, s => ({ ...s, name: e.target.value }))} /></AdminField><AdminField label="Fiyat (TL)"><input className="input" inputMode="decimal" value={service.price ?? ""} onChange={e => patch(service.id, s => ({ ...s, price: e.target.value === "" ? null : Number(e.target.value) }))} /></AdminField><AdminField label="Tahmini süre (dakika)"><input type="number" min={5} max={480} step={5} className="input" value={service.durationMinutes} onChange={e => patch(service.id, s => ({ ...s, durationMinutes: Number(e.target.value) || 30 }))} /></AdminField><AdminField label="Sıra"><input type="number" className="input" value={service.sortOrder} onChange={e => patch(service.id, s => ({ ...s, sortOrder: Number(e.target.value) }))} /></AdminField><AdminField label="İkon"><select className="input" value={service.icon} onChange={e => patch(service.id, s => ({ ...s, icon: e.target.value }))}>{SERVICE_ICONS.map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></AdminField><AdminField label="Fiyat etiketi"><input className="input" value={service.priceLabel || ""} onChange={e => patch(service.id, s => ({ ...s, priceLabel: e.target.value }))} placeholder="Değişken fiyat / Yakında" /></AdminField><AdminField label="Açıklama" className="sm:col-span-2"><textarea rows={3} className="input resize-none" value={service.description} onChange={e => patch(service.id, s => ({ ...s, description: e.target.value }))} /></AdminField>{(service.featured || service.packageItems?.length) && <AdminField label="Paket içeriği — her satıra bir madde" className="sm:col-span-2"><textarea rows={4} className="input resize-none" value={(service.packageItems || []).join("\n")} onChange={e => patch(service.id, s => ({ ...s, packageItems: e.target.value.split("\n").map(x => x.trim()).filter(Boolean) }))} /></AdminField>}</div><div className="mt-5 flex flex-wrap gap-x-5 gap-y-3 border-t border-line pt-4"><Check label="Aktif" checked={service.active} onChange={v => patch(service.id, s => ({ ...s, active: v }))} /><Check label="Online randevuya açık" checked={service.bookable && !service.whatsappOnly} disabled={service.status === "coming_soon" || service.whatsappOnly} onChange={v => patch(service.id, s => ({ ...s, bookable: v }))} /><Check label="Sadece WhatsApp" checked={Boolean(service.whatsappOnly)} onChange={v => patch(service.id, s => ({ ...s, whatsappOnly: v }))} /><Check label="Yakında" checked={service.status === "coming_soon"} onChange={v => patch(service.id, s => ({ ...s, status: v ? "coming_soon" : "active", bookable: v ? false : s.bookable }))} /><Check label="Premium vurgu" checked={Boolean(service.featured)} onChange={v => patch(service.id, s => ({ ...s, featured: v }))} /></div><p className="mt-4 text-xs text-faint">Müşteri randevu ekranında yaklaşık {service.durationMinutes} dk görünür; bu süre boyunca aynı personelin çakışan slotları otomatik kapanır. Süre değişikliği yalnızca yeni randevulara uygulanır; mevcut randevuların kayıt anındaki süresi korunur.</p></article>)}</div>
    {archived.length > 0 && <section className="mt-10"><h3 className="font-display text-2xl text-bone">Kaldırılan Hizmetler</h3><p className="mt-1 text-sm text-muted">Sitede görünmezler; geçmiş randevu kayıtları için veritabanında korunurlar.</p><div className="mt-4 grid gap-3 lg:grid-cols-2">{archived.map(s => { const count = reservations.filter(r => r.serviceId === s.id).length; return <article key={s.id} className="flex items-center justify-between gap-4 border border-line bg-surface p-4 opacity-75"><div><strong className="text-bone">{s.name}</strong><p className="mt-1 text-xs text-faint">{count ? `${count} randevu kaydıyla ilişkili` : "Randevu kaydı yok"}</p></div><button type="button" onClick={() => void restoreService(s)} className="shrink-0 border border-line-2 px-3 py-2 text-xs text-bone hover:border-brass hover:text-brass">Geri yükle</button></article> })}</div></section>}
  </>;
}

function MonthCalendar({ month, setMonth, selected, onSelect, settings, reservations, today, target }: { month: string; setMonth: (v: string) => void; selected: string; onSelect: (v: string) => void; settings: SiteSettings; reservations: Reservation[]; today: string; target: string }) {
  const cells = monthCells(month); const visibleMonth = month.slice(0, 7); const counts = new Map<string, number>(); reservations.filter(r => r.status !== "cancelled" && (target === "business" || r.barberId === target)).forEach(r => counts.set(r.date, (counts.get(r.date) ?? 0) + 1));
  return <section className="mt-6 border border-line bg-surface p-4 sm:p-6"><div className="flex flex-wrap items-center justify-between gap-4"><div><p className="eyebrow">Aylık görünüm</p><h3 className="mt-2 capitalize font-display text-2xl text-bone">{monthTitle(month)}</h3></div><div className="flex gap-2"><button onClick={() => setMonth(shiftMonth(month, -1))} className="grid h-10 w-10 place-items-center border border-line text-bone">←</button><button onClick={() => setMonth(today.slice(0, 7) + "-01")} className="border border-line px-3 text-xs text-muted">Bu ay</button><button onClick={() => setMonth(shiftMonth(month, 1))} className="grid h-10 w-10 place-items-center border border-line text-bone">→</button></div></div><div className="mt-5 grid grid-cols-7 gap-px bg-line text-center text-[.58rem] font-bold uppercase tracking-wider text-faint">{["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"].map(day => <div key={day} className="bg-ink-2 py-2">{day}</div>)}</div><div className="grid grid-cols-7 gap-px bg-line">{cells.map(value => { const inMonth = value.slice(0, 7) === visibleMonth; const past = value < today; const day = effectiveDay(settings, target, value); const closures = applicableClosures(settings, target, value); const fullClosed = !day.enabled || closures.some(c => c.type === "day"); const partial = closures.length > 0 && !fullClosed; const count = counts.get(value) ?? 0; const active = selected === value; return <button key={value} disabled={past} onClick={() => onSelect(value)} className={`relative min-h-20 bg-ink/45 p-2 text-left sm:min-h-24 sm:p-3 ${!inMonth ? "opacity-35" : ""} ${past ? "cursor-not-allowed opacity-25" : active ? "z-10 outline outline-1 outline-brass bg-brass/[.08]" : "hover:bg-ink/70"}`}><span className={`text-sm font-semibold ${active ? "text-brass" : fullClosed ? "text-rose-300" : "text-bone"}`}>{Number(value.slice(-2))}</span><div className="mt-3 space-y-1 text-[.55rem] font-bold uppercase tracking-[.08em] sm:text-[.58rem]">{fullClosed && <div className="truncate text-rose-300">Kapalı</div>}{partial && <div className="truncate text-rose-300">Kısmi kapalı</div>}{count > 0 && <div className="truncate text-amber-300">{count} randevu</div>}{!fullClosed && !partial && count === 0 && inMonth && !past && <div className="text-faint">Müsait</div>}</div>{value === today && <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-brass" />}</button> })}</div></section>;
}

function ScheduleTab({ settings, setSettings, reservations, save, notify, onRefreshReservations, onClosuresChange }: { settings: SiteSettings; setSettings: (s: SiteSettings) => void; reservations: Reservation[]; save: SaveSection; notify: (type: Flash["type"], text: string) => void; onRefreshReservations: () => Promise<void>; onClosuresChange: (closures: ScheduleClosure[]) => void }) {
  const [date, setDate] = useState(getToday()); const [month, setMonth] = useState(getToday().slice(0, 7) + "-01"); const [target, setTarget] = useState("business"); const [selected, setSelected] = useState<string[]>([]); const [rangeStart, setRangeStart] = useState("13:00"); const [rangeEnd, setRangeEnd] = useState("17:00"); const [internalNote, setInternalNote] = useState(""); const [publicMessage, setPublicMessage] = useState(""); const [showPublic, setShowPublic] = useState(false); const [saving, setSaving] = useState(false);
  const day = effectiveDay(settings, target, date); const slots = generateSlots(day, settings.slotIntervalMinutes); const dateClosures = applicableClosures(settings, target, date); const activeReservations = reservations.filter(r => r.date === date && r.status !== "cancelled" && (target === "business" || r.barberId === target));
  function slotState(time: string) { const end = toTime(toMinutes(time) + settings.slotIntervalMinutes); if (activeReservations.some(r => overlaps(time, end, r.time, r.endTime))) return "booked"; if (dateClosures.some(c => closureMatches(c, time, settings.slotIntervalMinutes))) return "closed"; return "available"; }
  async function createClosure(type: "day" | "slots" | "range") {
    if (saving) return;
    setSaving(true);
    try {
      const response = await fetch("/api/admin/closures", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date, type, scope: target === "business" ? "business" : "barber",
          barberId: target === "business" ? null : target, slots: selected,
          start: rangeStart, end: rangeEnd, internalNote, publicMessage, showPublicMessage: showPublic,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        notify("error", settingsError(data, "Kapatma yapılamadı."));
        if (response.status === 409) await onRefreshReservations();
        return;
      }
      onClosuresChange(data.settings.closures);
      setSelected([]);
      setInternalNote("");
      setPublicMessage("");
      setShowPublic(false);
      notify("ok", "Kapatma takvime eklendi.");
    } catch {
      notify("error", "Kapatma işleminin sonucu alınamadı. Takvimi yenileyip güncel durumu kontrol edin.");
    } finally {
      setSaving(false);
    }
  }

  async function reopen(id: string) {
    if (saving) return;
    setSaving(true);
    try {
      const response = await fetch("/api/admin/closures?id=" + encodeURIComponent(id), { method: "DELETE" });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        notify("error", data.error || "Kapatma kaldırılamadı.");
        return;
      }
      onClosuresChange(data.settings.closures);
      notify("ok", "Kapatma kaldırıldı.");
    } catch {
      notify("error", "Kapatmanın güncel durumu alınamadı. Takvimi yenileyip tekrar kontrol edin.");
    } finally {
      setSaving(false);
    }
  }
  function patchDay(key: DayKey, patch: Partial<WorkingHours[DayKey]>) { setSettings({ ...settings, workingHours: { ...settings.workingHours, [key]: { ...settings.workingHours[key], ...patch } } }); }
  const targetName = target === "business" ? "Salon geneli" : settings.barbers.find(b => b.id === target)?.bookingName || "Personel";
  return <><PanelHeading eyebrow="Çalışma Takvimi" title="Salon ve personel müsaitliği" description="Salonun standart çalışma planını yönetin; sonra salon geneli veya tek personel için izin, tatil, saat ve özel kapatma tanımlayın." />
    <section className="mt-8 border border-line bg-surface p-5 sm:p-6"><div className="flex flex-wrap items-end justify-between gap-4"><div><h3 className="font-display text-2xl text-bone">Randevu kuralları</h3><p className="mt-1 text-sm text-muted">Online randevu için ön bildirim süresini, tarih aralığını ve müşteri başına aktif randevu limitini belirleyin.</p></div><button onClick={() => void save("bookingPolicy", settings.bookingPolicy)} className="border border-brass/50 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-brass">Kuralları kaydet</button></div><div className="mt-6 grid gap-4 md:grid-cols-3"><AdminField label="Minimum önceden alma (dk)"><input type="number" min={0} max={1440} step={5} className="input" value={settings.bookingPolicy.minLeadMinutes} onChange={e => setSettings({ ...settings, bookingPolicy: { ...settings.bookingPolicy, minLeadMinutes: Number(e.target.value) || 0 } })} /></AdminField><AdminField label="Maksimum ileri tarih (gün)"><input type="number" min={1} max={365} className="input" value={settings.bookingPolicy.maxAdvanceDays} onChange={e => setSettings({ ...settings, bookingPolicy: { ...settings.bookingPolicy, maxAdvanceDays: Math.max(1, Number(e.target.value) || 1) } })} /></AdminField><AdminField label="Kişi başı aktif randevu limiti"><input type="number" min={1} max={20} className="input" value={settings.bookingPolicy.maxActiveReservationsPerContact} onChange={e => setSettings({ ...settings, bookingPolicy: { ...settings.bookingPolicy, maxActiveReservationsPerContact: Math.max(1, Number(e.target.value) || 1) } })} /></AdminField></div><p className="mt-4 text-xs leading-5 text-faint">Önerilen başlangıç: 30 dk ön süre, 90 gün ileri tarih, kişi başı 5 aktif randevu. Telefon ve e-posta normalize edilerek limit uygulanır.</p></section>
    <section className="mt-6 border border-line bg-surface p-5 sm:p-6"><div className="flex flex-wrap items-end justify-between gap-4"><div><h3 className="font-display text-2xl text-bone">Salon çalışma saatleri</h3><p className="mt-1 text-sm text-muted">Personel özel programları bu saatlerin dışına taşamaz.</p></div><button onClick={() => void save("workingHours", settings.workingHours)} className="border border-brass/50 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-brass">Çalışma saatlerini kaydet</button></div><div className="mt-6 grid gap-3 md:grid-cols-2 xl:grid-cols-3">{DAYS.map(([key, label]) => <div key={key} className="grid gap-3 border border-line bg-ink/30 p-3 sm:grid-cols-[1fr_auto_auto] sm:items-center"><label className="flex items-center gap-2 text-sm text-bone"><input type="checkbox" checked={settings.workingHours[key].enabled} onChange={e => patchDay(key, { enabled: e.target.checked })} />{label}</label><input type="time" className="input w-full !px-2 sm:!w-[7.2rem]" value={settings.workingHours[key].open} onChange={e => patchDay(key, { open: e.target.value })} /><input type="time" className="input w-full !px-2 sm:!w-[7.2rem]" value={settings.workingHours[key].close} onChange={e => patchDay(key, { close: e.target.value })} /></div>)}</div></section>
    <section className="mt-6 border border-line bg-surface p-5 sm:p-6"><AdminField label="Takvimde kimi yönetiyorsunuz?"><select className="input max-w-md" value={target} onChange={e => { setTarget(e.target.value); setSelected([]) }}><option value="business">Salon geneli</option>{settings.barbers.filter(b => b.active && !b.archived).map(b => <option key={b.id} value={b.id}>{b.bookingName}</option>)}</select></AdminField><p className="mt-3 text-xs leading-5 text-faint">Personel seçerseniz oluşturulan izin/kapatma yalnızca o kişinin randevularını etkiler. Salon geneli kapatma herkesi etkiler.</p></section>
    <MonthCalendar month={month} setMonth={setMonth} selected={date} onSelect={value => { setDate(value); setSelected([]) }} settings={settings} reservations={reservations} today={getToday()} target={target} />
    <section className="mt-6 border border-line bg-surface p-5 sm:p-6"><div className="grid gap-6 xl:grid-cols-[1.15fr_.85fr]"><div><div className="flex flex-wrap items-end justify-between gap-4"><div><h3 className="font-display text-2xl text-bone">{targetName} · günlük müsaitlik</h3><p className="mt-1 text-sm text-muted">Kapatma eklerken sistem bu kapsamdaki aktif randevuların saat aralıklarını kontrol eder.</p></div><AdminField label="Tarihe git"><input type="date" min={getToday()} value={date} onChange={e => { const value = e.target.value; if (isDateString(value) && value >= getToday()) { setDate(value); setMonth(value.slice(0, 7) + "-01"); setSelected([]); } }} className="input" /></AdminField></div><div className="mt-5 flex flex-wrap gap-3 text-[.62rem] uppercase tracking-wider text-faint"><span>□ Müsait</span><span className="text-amber-300">■ {target === "business" ? "Randevu var" : "Dolu"}</span><span className="text-rose-300">■ Kapalı</span></div>{!day.enabled ? <div className="mt-5 border border-rose-500/20 bg-rose-500/[.05] p-4 text-sm text-rose-200">Bu hedef için haftalık çalışma planı kapalı.</div> : <div className="mt-5 grid grid-cols-4 gap-2 sm:grid-cols-5 lg:grid-cols-6">{slots.map(time => { const state = slotState(time); const chosen = selected.includes(time); return <button key={time} disabled={state !== "available"} onClick={() => setSelected(v => v.includes(time) ? v.filter(x => x !== time) : [...v, time])} className={`min-h-11 border text-sm ${state === "booked" ? "border-amber-500/20 bg-amber-500/[.08] text-amber-300" : state === "closed" ? "border-rose-500/20 bg-rose-500/[.08] text-rose-300 line-through" : chosen ? "border-brass bg-brass text-ink" : "border-line-2 text-bone hover:border-brass"}`}>{time}</button> })}</div>}{activeReservations.length > 0 && <div className="mt-5 border border-amber-500/20 bg-amber-500/[.04] p-4"><p className="text-xs font-bold uppercase tracking-wider text-amber-300">Mevcut rezervasyonlar</p><div className="mt-2 flex flex-wrap gap-2">{activeReservations.map(r => <span key={r.id} className="border border-line px-2 py-1 text-xs text-bone">{r.time}–{r.endTime} · {r.name}</span>)}</div></div>}</div>
      <div className="border-t border-line pt-6 xl:border-l xl:border-t-0 xl:pl-6 xl:pt-0"><h3 className="font-display text-2xl text-bone">Kapatma oluştur</h3><p className="mt-1 text-sm leading-6 text-muted">{targetName} için uygulanır. Dahili not müşteriye gösterilmez.</p><div className="mt-5 grid gap-4"><AdminField label="Dahili admin notu"><input className="input" value={internalNote} onChange={e => setInternalNote(e.target.value)} placeholder="Örn. Personel izinli" /></AdminField><AdminField label="Müşteriye gösterilecek mesaj"><input className="input" value={publicMessage} onChange={e => setPublicMessage(e.target.value)} placeholder="Örn. Bu tarihte randevu veremiyoruz." /></AdminField><Check label="Bu mesajı müşteriye göster" checked={showPublic} onChange={setShowPublic} /></div><div className="mt-5 grid gap-3"><button disabled={saving || selected.length === 0} onClick={() => void createClosure("slots")} className="border border-brass/40 px-4 py-3 text-xs font-bold uppercase tracking-wider text-brass disabled:opacity-30">Seçili {selected.length || ""} saati kapat</button><div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]"><input type="time" className="input" value={rangeStart} onChange={e => setRangeStart(e.target.value)} /><input type="time" className="input" value={rangeEnd} onChange={e => setRangeEnd(e.target.value)} /><button disabled={saving} onClick={() => void createClosure("range")} className="min-h-11 border border-line-2 px-3 text-xs font-bold text-bone">Aralığı kapat</button></div><button disabled={saving} onClick={() => { if (confirm(`${formatDay(date)} ${targetName} için tamamen kapatılsın mı?`)) void createClosure("day") }} className="border border-rose-500/30 px-4 py-3 text-xs font-bold uppercase tracking-wider text-rose-300">Tüm günü kapat</button></div></div></div></section>
    <section className="mt-6"><h3 className="font-display text-2xl text-bone">Özel günler & kapatmalar</h3><p className="mt-1 text-sm text-muted">Salon ve personel bazlı istisnalar tek işlemle yeniden açılabilir.</p><div className="mt-4 grid gap-3 lg:grid-cols-2">{[...settings.closures].sort((a, b) => a.date.localeCompare(b.date)).map(c => { const scopeName = c.scope === "business" ? "Salon geneli" : settings.barbers.find(b => b.id === c.barberId)?.bookingName || "Personel"; return <article key={c.id} className="border border-line bg-surface p-4"><div className="flex items-start justify-between gap-4"><div><span className="text-[.58rem] font-bold uppercase tracking-wider text-brass">{scopeName}</span><strong className="mt-1 block capitalize text-bone">{formatDay(c.date)}</strong><p className="mt-1 text-sm text-muted">{c.type === "day" ? "Tüm gün kapalı" : c.type === "range" ? `${c.start} – ${c.end} kapalı` : `${c.slots.join(", ")} kapalı`}</p></div><button disabled={saving} onClick={() => void reopen(c.id)} className="shrink-0 disabled:opacity-50 border border-line px-3 py-2 text-xs text-bone hover:border-brass hover:text-brass">Kapatmayı kaldır</button></div>{c.internalNote && <p className="mt-3 text-xs text-muted"><span className="text-faint">Dahili:</span> {c.internalNote}</p>}{c.showPublicMessage && c.publicMessage && <p className="mt-1 text-xs text-bone-2"><span className="text-faint">Müşteri:</span> {c.publicMessage}</p>}</article> })}{settings.closures.length === 0 && <Empty text="Henüz özel kapalı gün veya saat tanımlanmadı." />}</div></section>
  </>;
}

function TeamTab({ settings, setSettings, save, reservations }: { settings: SiteSettings; setSettings: (s: SiteSettings) => void; save: SaveSection; reservations: Reservation[] }) {
  const [draft, setDraft] = useState({ name: "", bookingName: "", title: "", image: "" });
  function patch(id: string, fn: (b: Barber) => Barber) { setSettings({ ...settings, barbers: settings.barbers.map(b => b.id === id ? fn(b) : b) }); }
  function addStaff() { const name = draft.name.trim(); if (!name) return; let id = slugify(name) || "personel"; if (settings.barbers.some(b => b.id === id)) id = `${id}-${Date.now().toString(36).slice(-5)}`; const barber: Barber = { id, name, bookingName: draft.bookingName.trim() || name, title: draft.title.trim(), image: draft.image.trim(), imageAlt: name, accent: "#c6a464", active: false, archived: false, about: { experience: "", specialties: "", services: "", style: "", bio: "" }, serviceIds: [], scheduleMode: "business", workingHours: cloneHours(settings.workingHours) }; setSettings({ ...settings, barbers: [...settings.barbers, barber] }); setDraft({ name: "", bookingName: "", title: "", image: "" }); }
  function archive(barber: Barber) { const future = reservations.filter(r => r.barberId === barber.id && r.status !== "cancelled" && r.date >= getToday()); if (future.length) { alert(`${barber.name} için ${future.length} ileri tarihli aktif randevu bulunuyor. Önce bu randevuları yönetin; personel şimdilik kaldırılamaz.`); return; } if (!confirm(`${barber.name} ekipten kaldırılsın mı? Geçmiş randevular korunacak.`)) return; patch(barber.id, b => ({ ...b, active: false, archived: true })); }
  const availableServices = settings.services.filter(isOnlineBookable);
  const visible = settings.barbers.filter(b => !b.archived); const archived = settings.barbers.filter(b => b.archived);
  return <><div className="flex flex-wrap items-end justify-between gap-5"><PanelHeading eyebrow="Ekip / Yetkinlik / Çalışma" title="Personeli gerçek operasyona göre yönetin" description="Her personelin profilini, verdiği hizmetleri ve gerekirse salondan farklı haftalık çalışma saatlerini buradan yönetin." /><button onClick={() => void save("barbers", settings.barbers)} className="bg-brass px-5 py-3 text-xs font-bold uppercase tracking-wider text-ink">Ekip bilgilerini kaydet</button></div>
    <section className="mt-8 border border-line bg-surface p-5 sm:p-6"><h3 className="font-display text-2xl text-bone">Yeni ekip üyesi</h3><p className="mt-1 text-sm text-muted">Yeni kişi pasif olarak eklenir; gerçek bilgileri ve hizmetleri tamamladıktan sonra aktif edin.</p><div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4"><AdminField label="Ad soyad"><input className="input" value={draft.name} onChange={e => setDraft({ ...draft, name: e.target.value })} /></AdminField><AdminField label="Randevu ekranındaki isim"><input className="input" value={draft.bookingName} onChange={e => setDraft({ ...draft, bookingName: e.target.value })} /></AdminField><AdminField label="Ünvan"><input className="input" value={draft.title} onChange={e => setDraft({ ...draft, title: e.target.value })} /></AdminField><AdminField label="Fotoğraf yolu"><input className="input" value={draft.image} onChange={e => setDraft({ ...draft, image: e.target.value })} placeholder="/personel.jpeg" /></AdminField></div><button onClick={addStaff} disabled={!draft.name.trim()} className="mt-4 border border-brass/40 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-brass disabled:opacity-30">Ekip üyesi ekle</button></section>
    <div className="mt-7 grid gap-5 xl:grid-cols-2">{visible.map(b => <article key={b.id} className="border border-line bg-surface p-5"><div className="flex flex-wrap items-center justify-between gap-4"><div><strong className="text-bone">{b.name}</strong><p className="text-xs text-faint">{b.title || "Ünvan belirtilmedi"}</p></div><div className="flex items-center gap-3"><Check label="Aktif" checked={b.active} onChange={v => patch(b.id, x => ({ ...x, active: v }))} /><button onClick={() => archive(b)} className="border border-rose-500/25 px-2.5 py-1.5 text-xs text-rose-300">Kaldır</button></div></div><div className="mt-5 grid gap-4 sm:grid-cols-2"><AdminField label="Görünen isim"><input className="input" value={b.name} onChange={e => patch(b.id, x => ({ ...x, name: e.target.value }))} /></AdminField><AdminField label="Randevu ekranındaki isim"><input className="input" value={b.bookingName} onChange={e => patch(b.id, x => ({ ...x, bookingName: e.target.value }))} /></AdminField><AdminField label="Ünvan"><input className="input" value={b.title} onChange={e => patch(b.id, x => ({ ...x, title: e.target.value }))} /></AdminField><AdminField label="Fotoğraf yolu"><input className="input" value={b.image} onChange={e => patch(b.id, x => ({ ...x, image: e.target.value, imageAlt: x.imageAlt || x.name }))} placeholder="/calisan.jpeg" /></AdminField><AdminField label="Deneyim"><input className="input" value={b.about.experience} onChange={e => patch(b.id, x => ({ ...x, about: { ...x.about, experience: e.target.value } }))} placeholder="Gerçek bilgi geldiğinde ekleyin" /></AdminField><AdminField label="Uzmanlık alanları"><input className="input" value={b.about.specialties} onChange={e => patch(b.id, x => ({ ...x, about: { ...x.about, specialties: e.target.value } }))} /></AdminField><AdminField label="Hizmet verdiği işlemler — açıklama"><input className="input" value={b.about.services} onChange={e => patch(b.id, x => ({ ...x, about: { ...x.about, services: e.target.value } }))} /></AdminField><AdminField label="Çalışma tarzı"><input className="input" value={b.about.style} onChange={e => patch(b.id, x => ({ ...x, about: { ...x.about, style: e.target.value } }))} /></AdminField><AdminField label="Kısa biyografi" className="sm:col-span-2"><textarea rows={4} className="input resize-none" value={b.about.bio} onChange={e => patch(b.id, x => ({ ...x, about: { ...x.about, bio: e.target.value } }))} /></AdminField></div>
      <div className="mt-6 border-t border-line pt-5"><h4 className="text-xs font-bold uppercase tracking-wider text-bone">Randevuya açık hizmetler</h4><p className="mt-1 text-xs text-faint">Müşteri bir hizmet seçtiğinde yalnızca burada işaretli personel gösterilir.</p><div className="mt-4 grid gap-2 sm:grid-cols-2">{availableServices.map(service => <Check key={service.id} label={service.name} checked={b.serviceIds.includes(service.id)} onChange={checked => patch(b.id, x => ({ ...x, serviceIds: checked ? [...new Set([...x.serviceIds, service.id])] : x.serviceIds.filter(id => id !== service.id) }))} />)}</div></div>
      <div className="mt-6 border-t border-line pt-5"><div className="grid gap-4 sm:grid-cols-[1fr_15rem] sm:items-end"><div><h4 className="text-xs font-bold uppercase tracking-wider text-bone">Haftalık çalışma planı</h4><p className="mt-1 text-xs text-faint">Salon planını kullanabilir veya bu kişi için özel program tanımlayabilirsiniz.</p></div><select className="input" value={b.scheduleMode} onChange={e => patch(b.id, x => ({ ...x, scheduleMode: e.target.value === "custom" ? "custom" : "business" }))}><option value="business">Salon saatlerini kullan</option><option value="custom">Özel program kullan</option></select></div>{b.scheduleMode === "custom" && <div className="mt-4 grid gap-2">{DAYS.map(([key, label]) => <div key={key} className="grid gap-2 border border-line bg-ink/30 p-3 sm:grid-cols-[1fr_7rem_7rem] sm:items-center"><label className="flex items-center gap-2 text-sm text-bone"><input type="checkbox" checked={b.workingHours[key].enabled} onChange={e => patch(b.id, x => ({ ...x, workingHours: { ...x.workingHours, [key]: { ...x.workingHours[key], enabled: e.target.checked } } }))} />{label}</label><input type="time" className="input !px-2" value={b.workingHours[key].open} onChange={e => patch(b.id, x => ({ ...x, workingHours: { ...x.workingHours, [key]: { ...x.workingHours[key], open: e.target.value } } }))} /><input type="time" className="input !px-2" value={b.workingHours[key].close} onChange={e => patch(b.id, x => ({ ...x, workingHours: { ...x.workingHours, [key]: { ...x.workingHours[key], close: e.target.value } } }))} /></div>)}</div>}</div>
    </article>)}</div>
    {archived.length > 0 && <section className="mt-10"><h3 className="font-display text-2xl text-bone">Kaldırılan ekip üyeleri</h3><div className="mt-4 grid gap-3 lg:grid-cols-2">{archived.map(b => <article key={b.id} className="flex items-center justify-between gap-4 border border-line bg-surface p-4 opacity-70"><div><strong className="text-bone">{b.name}</strong><p className="text-xs text-faint">Geçmiş randevular korunuyor</p></div><button onClick={() => patch(b.id, x => ({ ...x, archived: false, active: false }))} className="border border-line-2 px-3 py-2 text-xs text-bone">Geri yükle</button></article>)}</div></section>}
  </>;
}

function SiteTab({ settings, setSettings, save, capabilities }: { settings: SiteSettings; setSettings: (s: SiteSettings) => void; save: SaveSection; capabilities: Capabilities }) {
  const c = settings.contact; const n = settings.notifications; const patch = (key: keyof typeof c, value: string | boolean) => setSettings({ ...settings, contact: { ...c, [key]: value } }); const patchNotification = (key: keyof typeof n, value: string | boolean) => setSettings({ ...settings, notifications: { ...n, [key]: value } });
  return <><PanelHeading eyebrow="İletişim & Bildirimler" title="Tek merkezden iletişim" description="Telefon, WhatsApp, adres ve yeni randevu e-posta bildirimlerini buradan yönetin. SMTP şifreleri güvenlik için yalnızca sunucu environment ayarlarında tutulur." />{!capabilities.adminPasswordStrong && <div className="mt-6 border border-rose-500/30 bg-rose-500/[.06] p-4 text-sm leading-6 text-rose-200"><strong>Canlı yayın öncesi güvenlik:</strong> ADMIN_PASSWORD en az 16 karakter; büyük/küçük harf ve rakam içeren benzersiz bir parola olmalı. Mevcut parola bu eşiği karşılamıyor.</div>}<div className="mt-8 grid gap-6 xl:grid-cols-2"><section className="border border-line bg-surface p-5 sm:p-6"><h3 className="font-display text-2xl text-bone">İletişim bilgileri</h3><div className="mt-5 grid gap-4 sm:grid-cols-2"><AdminField label="Telefon"><input className="input" value={c.phone} onChange={e => patch("phone", e.target.value)} placeholder="Boş bırakılabilir" /></AdminField><AdminField label="WhatsApp numarası"><input className="input" value={c.whatsapp} onChange={e => patch("whatsapp", e.target.value)} placeholder="Ülke koduyla birlikte" /></AdminField><AdminField label="E-posta"><input className="input" value={c.email} onChange={e => patch("email", e.target.value)} /></AdminField><AdminField label="Instagram URL"><input className="input" value={c.instagram} onChange={e => patch("instagram", e.target.value)} /></AdminField><AdminField label="Açık adres" className="sm:col-span-2"><textarea rows={3} className="input resize-none" value={c.address} onChange={e => patch("address", e.target.value)} placeholder="Adres bilinmiyorsa boş bırakın" /></AdminField><AdminField label="Harita bağlantısı" className="sm:col-span-2"><input className="input" value={c.mapsUrl} onChange={e => patch("mapsUrl", e.target.value)} /></AdminField></div><div className="mt-5"><Check label="Çalışma saatlerini iletişim alanında göster" checked={c.showWorkingHours} onChange={v => patch("showWorkingHours", v)} /></div><button onClick={() => void save("contact", settings.contact)} className="mt-6 bg-brass px-5 py-3 text-xs font-bold uppercase tracking-wider text-ink">İletişim bilgilerini kaydet</button></section>
    <section className="border border-line bg-surface p-5 sm:p-6"><div className="flex items-start justify-between gap-4"><div><h3 className="font-display text-2xl text-bone">Randevu e-postaları</h3><p className="mt-1 text-sm leading-6 text-muted">İşletme yeni randevudan haberdar olabilir; müşteriye onay ve iptal e-postaları gönderilebilir. E-posta hatası randevu kaydını etkilemez.</p></div><span className={`shrink-0 border px-2.5 py-1 text-[.58rem] font-bold uppercase tracking-wider ${capabilities.emailTransportConfigured ? "border-emerald-500/30 text-emerald-300" : "border-amber-500/30 text-amber-300"}`}>{capabilities.emailTransportConfigured ? "SMTP tanımlı" : "SMTP ayarı gerekli"}</span></div><div className="mt-6 grid gap-4"><AdminField label="İşletme bildirim alıcısı"><input type="email" className="input" value={n.recipientEmail} onChange={e => patchNotification("recipientEmail", e.target.value)} placeholder="ornek@studiozenit.com" /></AdminField><Check label="İşletmeye yeni randevu e-postası gönder" checked={n.emailEnabled} onChange={v => patchNotification("emailEnabled", v)} /><Check label="Müşteriye onay ve iptal e-postaları gönder" checked={n.customerEmailEnabled} onChange={v => patchNotification("customerEmailEnabled", v)} /></div>{!capabilities.emailTransportConfigured && <div className="mt-5 border border-amber-500/20 bg-amber-500/[.05] p-4 text-xs leading-5 text-amber-200">Panel ayarı hazır; fakat e-posta gönderebilmek için hosting veya .env.local içinde SMTP_HOST ve SMTP_FROM başta olmak üzere SMTP bilgileri tanımlanmalı.</div>}{!capabilities.siteUrlConfigured && <div className="mt-3 border border-amber-500/20 bg-amber-500/[.05] p-4 text-xs leading-5 text-amber-200">Müşteriye gönderilen takip bağlantısının doğru domaini kullanması için canlı ortamda NEXT_PUBLIC_SITE_URL tanımlanmalı.</div>}<button onClick={() => void save("notifications", settings.notifications)} className="mt-6 border border-brass/50 px-5 py-3 text-xs font-bold uppercase tracking-wider text-brass">Bildirim ayarlarını kaydet</button></section></div></>;
}

function PanelHeading({ eyebrow, title, description }: { eyebrow: string; title: string; description: string }) { return <div className="max-w-3xl"><p className="eyebrow">{eyebrow}</p><h1 className="mt-3 font-display text-4xl font-medium text-bone sm:text-5xl">{title}</h1><p className="mt-4 text-sm leading-6 text-muted">{description}</p></div> }
function AdminField({ label, children, className = "" }: { label: string; children: React.ReactNode; className?: string }) { return <label className={className}><span className="mb-2 block text-[.62rem] font-bold uppercase tracking-[.14em] text-faint">{label}</span>{children}</label> }
function Check({ label, checked, onChange, disabled = false }: { label: string; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) { return <label className={`inline-flex items-center gap-2 text-sm text-bone ${disabled ? "cursor-not-allowed opacity-45" : ""}`}><input type="checkbox" checked={checked} disabled={disabled} onChange={e => onChange(e.target.checked)} className="h-4 w-4 accent-[#c6a464]" /><span>{label}</span></label> }
function Empty({ text }: { text: string }) { return <div className="border border-dashed border-line p-10 text-center text-sm text-muted">{text}</div> }
