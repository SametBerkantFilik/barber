"use client";

import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type { Barber, BookingPolicy, Service, TimeSlot } from "@/types";
import { getAvailability, submitReservation, type AvailabilityResult, type ReservationReceipt } from "@/lib/api";
import { EASE } from "@/lib/motion";
import { addDaysToDate, currentIstanbulDateTime, isOnlineBookable } from "@/lib/server/schedule";
import Container from "./ui/Container";
import SectionHeading from "./ui/SectionHeading";
import ServiceIcon from "./ServiceIcon";
import TurnstileWidget from "./TurnstileWidget";

interface FormState { serviceId: string; barberId: string; date: string; time: string; name: string; phone: string; email: string; note: string; }
const EMPTY: FormState = { serviceId: "", barberId: "", date: "", time: "", name: "", phone: "", email: "", note: "" };
const STEPS = ["Hizmet", "Berber", "Tarih & Saat", "Bilgiler"];

function formatDate(value: string) { return value ? new Date(`${value}T12:00:00`).toLocaleDateString("tr-TR", { day: "numeric", month: "long", weekday: "long" }) : ""; }
function formatPrice(service?: Service) { if (!service) return "—"; return service.price !== null ? `${new Intl.NumberFormat("tr-TR").format(service.price)} TL` : service.priceLabel || "İletişim"; }
function validPhone(value: string) { const digits = value.replace(/\D/g, ""); return value.length <= 24 && digits.length >= 10 && digits.length <= 15 && /^[0-9\s\-+()]+$/.test(value); }
export default function Reservation({ services, barbers, bookingPolicy, turnstileSiteKey }: { services: Service[]; barbers: Barber[]; bookingPolicy: BookingPolicy; turnstileSiteKey: string }) {
  const bookingServices = useMemo(() => services.filter((item) => isOnlineBookable(item) && barbers.some((barber) => barber.active && !barber.archived && barber.serviceIds.includes(item.id))).sort((a, b) => a.sortOrder - b.sortOrder), [services, barbers]);
  const [form, setForm] = useState<FormState>(EMPTY);
  const bookingBarbers = useMemo(() => barbers.filter((item) => item.active && !item.archived && (!form.serviceId || item.serviceIds.includes(form.serviceId))), [barbers, form.serviceId]);
  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState(1);
  const [availability, setAvailability] = useState<{ key: string; data: AvailabilityResult | null }>({ key: "", data: null });
  const [availabilityRevision, setAvailabilityRevision] = useState(0);
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});
  const [receipt, setReceipt] = useState<{ reservation: ReservationReceipt; trackingPath: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [turnstileToken,setTurnstileToken]=useState("");
  const [turnstileReset,setTurnstileReset]=useState(0);
  const today = currentIstanbulDateTime().date;
  const maxDate = addDaysToDate(today, bookingPolicy.maxAdvanceDays);
  const availabilityKey = form.serviceId && form.barberId && form.date
    ? `${form.serviceId}:${form.barberId}:${form.date}:${availabilityRevision}`
    : "";
  const currentAvailability = availability.key === availabilityKey ? availability.data : null;
  const loadingSlots = Boolean(availabilityKey && availability.key !== availabilityKey);

  useEffect(() => {
    if (!form.serviceId || !form.barberId || !form.date) return;
    let active = true;
    void getAvailability(form.barberId, form.serviceId, form.date).then((data) => {
      if (active) setAvailability({ key: availabilityKey, data });
    });
    return () => { active = false; };
  }, [form.serviceId, form.barberId, form.date, availabilityKey]);

  const refreshAvailability = () => setAvailabilityRevision((current) => current + 1);
  const update = (key: keyof FormState, value: string) => { setForm((current) => ({ ...current, [key]: value })); setErrors((current) => ({ ...current, [key]: undefined })); setSubmitError(""); };
  const selectService = (serviceId: string) => { setForm((current) => ({ ...current, serviceId, barberId: "", date: "", time: "" })); setErrors({}); setSubmitError(""); };
  const selectBarber = (barberId: string) => {
    if (barberId !== form.barberId) {
      setForm((current) => ({ ...current, barberId, time: "" }));
      refreshAvailability();
    }
    setErrors((current) => ({ ...current, barberId: undefined, time: undefined }));
    setSubmitError("");
  };
  const updateDate = (date: string) => {
    setForm((current) => ({ ...current, date, time: "" }));
    setErrors((current) => ({ ...current, date: undefined, time: undefined }));
    setSubmitError("");
    refreshAvailability();
  };

  const validate = () => {
    const nextErrors: Partial<Record<keyof FormState, string>> = {};
    if (step === 0 && !form.serviceId) nextErrors.serviceId = "Lütfen bir hizmet seçin.";
    if (step === 1 && !form.barberId) nextErrors.barberId = "Lütfen bir berber seçin.";
    if (step === 2) {
      if (!form.date) nextErrors.date = "Lütfen tarih seçin.";
      else if (form.date < today || form.date > maxDate) nextErrors.date = "Randevuya açık bir tarih seçin.";
      if (!currentAvailability?.slots.some((slot) => slot.time === form.time && slot.status === "available")) {
        nextErrors.time = "Lütfen uygun bir saat seçin.";
      }
    }
    if (step === 3) { if (form.name.trim().length < 2) nextErrors.name = "Ad soyad gerekli."; if (!form.phone.trim()) nextErrors.phone = "Telefon gerekli."; else if (!validPhone(form.phone.trim())) nextErrors.phone = "Geçerli bir telefon numarası girin."; if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) nextErrors.email = "Geçerli bir e-posta adresi girin."; }
    setErrors(nextErrors); return Object.keys(nextErrors).length === 0;
  };
  const next = () => { if (!validate()) return; setDirection(1); setStep((current) => Math.min(current + 1, STEPS.length - 1)); };
  const back = () => { setDirection(-1); setStep((current) => Math.max(current - 1, 0)); setSubmitError(""); };

  const submit = async () => {
    if (step !== STEPS.length - 1 || submitting || (turnstileSiteKey && !turnstileToken) || !validate()) return;
    setSubmitting(true);
    setSubmitError("");
    const result = await submitReservation({ ...form, turnstileToken });
    if (result.ok) {
      setReceipt({ reservation: result.reservation, trackingPath: result.trackingPath });
      setForm(EMPTY);
      setStep(0);
      setErrors({});
      setAvailability({ key: "", data: null });
    } else {
      setSubmitError(result.error);
      if (result.conflict) {
        setForm((current) => ({ ...current, time: "" }));
        setDirection(-1);
        setStep(2);
        refreshAvailability();
      }
    }
    setTurnstileToken("");
    setTurnstileReset((value) => value + 1);
    setSubmitting(false);
  };

  const service = bookingServices.find((item) => item.id === form.serviceId);
  const barber = bookingBarbers.find((item) => item.id === form.barberId);
  const duration = currentAvailability?.durationMinutes ?? service?.durationMinutes;
  const summary = [{ label: "Hizmet", value: service?.name }, { label: "Süre", value: duration ? `${duration} dk` : undefined }, { label: "Berber", value: barber?.bookingName }, { label: "Tarih", value: form.date ? formatDate(form.date) : undefined }, { label: "Saat", value: form.time }];

  return (
    <section id="reservation" aria-labelledby="reservation-title" className="relative scroll-mt-20 overflow-hidden bg-ink py-24 sm:py-32 lg:py-40">
      <div aria-hidden="true" className="absolute -right-52 top-12 h-[34rem] w-[34rem] rounded-full bg-brass/[0.06] blur-[110px]" />
      <Container>
        <SectionHeading eyebrow="Online randevu" title="Koltuğunuzu" accent="dört adımda ayırın" description="Takvim; çalışma saatlerini, mevcut randevuları ve işletme tarafından kapatılan özel gün veya saatleri anlık olarak dikkate alır." />
        <div className="mt-16 overflow-hidden border border-line bg-surface lg:mt-24">
          <AnimatePresence mode="wait">
            {receipt ? (
              <motion.div key="success" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.5, ease: EASE }} className="px-5 py-16 text-center sm:px-12 sm:py-20" role="status" aria-live="polite">
                <div className="mx-auto grid h-16 w-16 place-items-center border border-brass/50 bg-brass/10 text-2xl text-brass">✓</div>
                <h2 className="mt-7 font-display text-4xl font-medium text-bone">{receipt.reservation.status === "confirmed" ? "Randevunuz onaylandı" : "Randevu talebiniz alındı"}</h2>
                <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-muted">
                  Teşekkürler, {receipt.reservation.name.split(" ")[0]}. {receipt.reservation.status === "confirmed"
                    ? "Belirtilen tarih ve saatte sizi Studio Zenit’te bekliyoruz."
                    : "Randevunuzun güncel durumunu takip bağlantınızdan görebilirsiniz."}
                </p>
                <dl className="mx-auto mt-9 grid max-w-4xl grid-cols-2 gap-px overflow-hidden border border-line bg-line sm:grid-cols-5">
                  {[
                    { label: "Hizmet", value: receipt.reservation.serviceName },
                    { label: "Berber", value: receipt.reservation.barberName },
                    { label: "Tarih", value: formatDate(receipt.reservation.date) },
                    { label: "Saat", value: `${receipt.reservation.time} – ${receipt.reservation.endTime}` },
                    { label: "Süre", value: `${receipt.reservation.durationMinutes} dk` },
                  ].map((item) => <div key={item.label} className="bg-surface p-4 sm:p-5"><dt className="text-[0.65rem] font-bold uppercase tracking-[0.14em] text-faint">{item.label}</dt><dd className="mt-2 text-sm font-medium text-bone">{item.value}</dd></div>)}
                </dl>
                <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row"><a href={receipt.trackingPath} className="inline-flex min-h-12 items-center justify-center bg-brass px-6 text-xs font-bold uppercase tracking-[0.16em] text-ink transition-colors hover:bg-brass-2">Randevumu görüntüle</a><button type="button" onClick={() => { setReceipt(null); setSubmitError(""); }} className="min-h-12 border border-line-2 px-6 text-xs font-bold uppercase tracking-[0.16em] text-bone transition-colors hover:border-brass hover:text-brass">Yeni randevu oluştur</button></div><p className="mx-auto mt-4 max-w-xl text-xs leading-5 text-faint">Takip bağlantınızı saklayarak randevunuzun güncel durumunu kontrol edebilirsiniz.</p>
              </motion.div>
            ) : (
              <motion.div key="flow" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="grid lg:grid-cols-[0.76fr_1.24fr]">
                <aside className="flex flex-col border-b border-line bg-ink-2 p-6 sm:p-9 lg:border-b-0 lg:border-r lg:p-10">
                  <div><p className="eyebrow">Randevu özeti</p><p className="mt-3 text-sm leading-6 text-muted">Seçimleriniz ilerledikçe bu alanda görünür.</p></div>
                  <dl className="mt-8 divide-y divide-line border-y border-line">{summary.map((row) => <div key={row.label} className="flex items-start justify-between gap-5 py-4"><dt className="text-[0.62rem] font-bold uppercase tracking-[0.18em] text-faint">{row.label}</dt><dd className={`max-w-[65%] text-right text-sm font-medium ${row.value ? "text-bone" : "text-faint/45"}`}>{row.value || "—"}</dd></div>)}</dl>
                  <div className="mt-7 lg:mt-auto lg:pt-12"><div className="flex items-end justify-between border-t border-line pt-5"><span className="text-xs font-bold uppercase tracking-[0.16em] text-muted">Toplam</span><span className="font-display text-2xl font-semibold text-brass">{formatPrice(service)}</span></div><p className="mt-4 text-xs leading-5 text-faint">Randevu oluşturulmadan hemen önce müsaitlik sunucuda yeniden doğrulanır.</p></div>
                </aside>

                <div className="p-5 sm:p-8 lg:p-10">
                  <div className="grid grid-cols-4 gap-2 border-b border-line pb-6">{STEPS.map((label, index) => <div key={label}><div className={`h-0.5 transition-colors ${index <= step ? "bg-brass" : "bg-line-2"}`} /><div className={`mt-2 text-[0.58rem] font-bold uppercase tracking-[0.13em] ${index === step ? "text-bone" : "text-faint"}`}>{index + 1}. <span className="hidden sm:inline">{label}</span></div></div>)}</div>
                  <form onSubmit={(event) => {
                    event.preventDefault();
                    if (step < STEPS.length - 1) next();
                    else void submit();
                  }}>
                    <fieldset disabled={submitting} className="min-h-[27rem] min-w-0 pt-8">
                      <AnimatePresence mode="wait" custom={direction}>
                        <motion.div key={step} custom={direction} initial={{ opacity: 0, x: direction * 14 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: direction * -14 }} transition={{ duration: 0.28, ease: EASE }}>
                          {step === 0 && <><StepTitle title="Hizmetinizi seçin" subtitle="Randevuya açık Studio Zenit hizmetlerinden birini seçin."/><div className="grid gap-3 sm:grid-cols-2">{bookingServices.map((item) => <OptionCard key={item.id} active={form.serviceId === item.id} onClick={() => selectService(item.id)} ariaLabel={`${item.name} seç`}><div className="flex items-start gap-4"><span className="grid h-10 w-10 shrink-0 place-items-center border border-line-2 text-brass"><ServiceIcon icon={item.icon} className="h-5 w-5"/></span><div className="min-w-0 text-left"><div className="font-medium text-bone">{item.name}</div><div className="mt-1 text-xs text-brass">{formatPrice(item)} <span className="text-faint">· ~{item.durationMinutes} dk</span></div></div></div></OptionCard>)}</div>{bookingServices.length === 0 && <p className="mt-4 text-sm text-muted">Şu anda online randevuya açık hizmet yok.</p>}{errors.serviceId && <ErrorText text={errors.serviceId}/>}</>}
                          {step === 1 && <><StepTitle title="Berberinizi seçin" subtitle="Yalnızca seçtiğiniz hizmeti veren ekip üyeleri gösterilir."/>{bookingBarbers.length ? <div className="grid gap-3 sm:grid-cols-2">{bookingBarbers.map((item) => <OptionCard key={item.id} active={form.barberId === item.id} onClick={() => selectBarber(item.id)} ariaLabel={`${item.bookingName} seç`}><div className="flex items-center gap-4"><div className="relative h-14 w-14 shrink-0 overflow-hidden bg-ink">{item.image ? <Image src={item.image} alt="" fill sizes="56px" className="object-cover"/> : <span className="grid h-full w-full place-items-center font-display text-xl italic text-brass/50">Z</span>}</div><div className="text-left"><div className="font-medium text-bone">{item.bookingName}</div><div className="mt-1 text-xs text-faint">{item.title}</div></div></div></OptionCard>)}</div> : <div className="border border-dashed border-line p-6 text-sm text-muted">Bu hizmet için henüz randevuya açık personel tanımlanmamış.</div>}{errors.barberId && <ErrorText text={errors.barberId}/>}</>}
                          {step === 2 && <><StepTitle title="Tarih ve saati seçin" subtitle={`Dolu, çalışma dışı veya randevu kuralına uymayan saatler seçilemez. En erken randevu yaklaşık ${bookingPolicy.minLeadMinutes} dakika sonrasıdır.`}/><Field label="Tarih" htmlFor="reservation-date"><input id="reservation-date" type="date" min={today} max={maxDate} value={form.date} onChange={(event) => updateDate(event.target.value)} className="input"/></Field>{errors.date && <ErrorText text={errors.date}/>}<div className="mt-6"><p className="mb-3 text-xs font-bold uppercase tracking-[0.15em] text-faint">Müsait saatler</p>{!form.date ? <div className="border border-dashed border-line p-6 text-sm text-muted">Önce tarih seçin.</div> : loadingSlots || !currentAvailability ? <div className="grid grid-cols-4 gap-2 sm:grid-cols-5">{Array.from({length:10}).map((_,i)=><div key={i} className="h-11 animate-pulse bg-ink/50"/>)}</div> : currentAvailability.error ? <div className="border border-rose-500/30 bg-rose-500/[0.05] p-4 text-sm text-rose-300">Müsaitlik bilgisi alınamadı. <button type="button" onClick={refreshAvailability} className="font-semibold underline underline-offset-2">Tekrar dene</button></div> : <SlotPicker slots={currentAvailability.slots} selected={form.time} onSelect={(time)=>update("time",time)} dayClosed={currentAvailability.dayClosed} publicMessage={currentAvailability.publicMessage}/>}</div>{errors.time && <ErrorText text={errors.time}/>}</>}
                          {step === 3 && <><StepTitle title="İletişim bilgileri" subtitle="Randevunuzu tamamlamak için iletişim bilgilerinizi girin."/><div className="grid gap-4 sm:grid-cols-2"><Field label="Ad soyad" htmlFor="reservation-name"><input id="reservation-name" value={form.name} onChange={(event)=>update("name",event.target.value)} maxLength={80} autoComplete="name" className="input"/></Field><Field label="Telefon" htmlFor="reservation-phone"><input id="reservation-phone" inputMode="tel" value={form.phone} onChange={(event)=>update("phone",event.target.value)} placeholder="05xx xxx xx xx" autoComplete="tel" maxLength={24} className="input"/></Field><Field label="E-posta" htmlFor="reservation-email"><input id="reservation-email" type="email" value={form.email} onChange={(event)=>update("email",event.target.value)} placeholder="ornek@email.com" autoComplete="email" maxLength={160} className="input"/></Field></div>{errors.name && <ErrorText text={errors.name}/>} {errors.phone && <ErrorText text={errors.phone}/>} {errors.email && <ErrorText text={errors.email}/>}<p className="mt-3 text-xs leading-5 text-faint">E-posta adresiniz yalnızca randevu durum bildirimleri ve size özel takip bağlantısı için kullanılır. Kişisel verilerin işlenmesine ilişkin <Link href="/kvkk" target="_blank" className="text-brass underline decoration-brass/40 underline-offset-2">Randevu Formu Aydınlatma Metni</Link>ni inceleyebilirsiniz.</p><div className="mt-4"><Field label="Not (isteğe bağlı)" htmlFor="reservation-note"><textarea id="reservation-note" value={form.note} onChange={(event)=>update("note",event.target.value)} rows={4} maxLength={400} placeholder="Özel bir isteğiniz varsa belirtebilirsiniz." className="input resize-none"/></Field></div><TurnstileWidget siteKey={turnstileSiteKey} onToken={setTurnstileToken} resetKey={turnstileReset}/>{turnstileSiteKey&&<p className="mt-2 text-[.68rem] leading-5 text-faint">Güvenlik doğrulaması spam ve sahte randevuları azaltmak için kullanılır.</p>}</>}
                        </motion.div>
                      </AnimatePresence>
                    </fieldset>
                    <AnimatePresence>{submitError && <motion.p initial={{opacity:0,y:-6}} animate={{opacity:1,y:0}} exit={{opacity:0}} role="alert" className="mt-6 border border-rose-500/30 bg-rose-500/[0.06] px-4 py-3 text-sm text-rose-300">{submitError}</motion.p>}</AnimatePresence>
                    <div className="mt-8 flex items-center justify-between border-t border-line pt-6"><button type="button" onClick={back} disabled={step===0||submitting} className="min-h-11 px-3 text-xs font-bold uppercase tracking-[0.14em] text-muted transition-colors enabled:hover:text-bone disabled:opacity-30">Geri</button>{step < STEPS.length - 1 ? <button type="submit" className="inline-flex min-h-12 items-center gap-4 bg-brass px-7 text-xs font-bold uppercase tracking-[0.15em] text-ink transition-colors hover:bg-brass-2">Devam</button> : <button type="submit" disabled={submitting||Boolean(turnstileSiteKey&&!turnstileToken)} className="inline-flex min-h-12 items-center gap-3 bg-brass px-7 text-xs font-bold uppercase tracking-[0.15em] text-ink transition-colors hover:bg-brass-2 disabled:opacity-65">{submitting && <span className="h-4 w-4 animate-spin rounded-full border-2 border-ink/25 border-t-ink"/>}{submitting ? "Randevu oluşturuluyor…" : "Randevuyu oluştur"}</button>}</div>
                  </form>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </Container>
    </section>
  );
}

function SlotPicker({ slots, selected, onSelect, dayClosed, publicMessage }: { slots: TimeSlot[]; selected: string; onSelect: (time:string)=>void; dayClosed:boolean; publicMessage:string|null }) {
  if (!slots.length) return <div className="border border-line bg-ink/35 p-5 text-sm leading-6 text-muted">{publicMessage || (dayClosed ? "Bu gün randevuya kapalı." : "Bu tarih için randevu saati bulunmuyor.")}</div>;
  return <><div className="grid grid-cols-4 gap-2 sm:grid-cols-5">{slots.map((slot) => { const disabled=slot.status!=="available"; return <button key={slot.time} type="button" disabled={disabled} onClick={()=>onSelect(slot.time)} title={slot.status==="booked"?"Dolu":slot.status==="closed"?"Randevuya kapalı":"Müsait"} className={`min-h-11 border text-sm font-medium transition-colors ${selected===slot.time?"border-brass bg-brass text-ink":disabled?"cursor-not-allowed border-line bg-ink/30 text-faint/50 line-through":"border-line-2 text-bone hover:border-brass hover:text-brass"}`}>{slot.time}</button>; })}</div>{publicMessage && <p className="mt-4 border-l border-brass pl-3 text-sm leading-6 text-bone-2">{publicMessage}</p>}<div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-[0.62rem] uppercase tracking-[0.12em] text-faint"><span>Normal: müsait</span><span className="line-through">Çizili: dolu/kapalı</span></div></>;
}
function StepTitle({ title, subtitle }: { title:string; subtitle:string }) { return <div className="mb-6"><h3 className="font-display text-3xl font-medium text-bone">{title}</h3><p className="mt-2 text-sm leading-6 text-muted">{subtitle}</p></div>; }
function OptionCard({ active, onClick, ariaLabel, children }: { active:boolean; onClick:()=>void; ariaLabel:string; children:React.ReactNode }) { return <button type="button" onClick={onClick} aria-label={ariaLabel} aria-pressed={active} className={`min-h-20 border p-4 text-left transition-all ${active?"border-brass bg-brass/[0.08]":"border-line bg-ink/35 hover:border-line-2 hover:bg-ink/55"}`}>{children}</button>; }
function Field({ label, htmlFor, children }: { label:string; htmlFor:string; children:React.ReactNode }) { return <label htmlFor={htmlFor} className="block"><span className="mb-2 block text-[0.62rem] font-bold uppercase tracking-[0.16em] text-faint">{label}</span>{children}</label>; }
function ErrorText({ text }: { text:string }) { return <p className="mt-2 text-xs text-rose-400" role="alert">{text}</p>; }
