"use client";

import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useMemo, useState } from "react";
import { BARBERS, SERVICES, TIME_SLOTS } from "@/lib/data";
import { getAvailability, submitReservation } from "@/lib/api";
import { EASE } from "@/lib/motion";
import Container from "./ui/Container";
import SectionHeading from "./ui/SectionHeading";

interface FormState {
  serviceId: string;
  barberId: string;
  date: string;
  time: string;
  name: string;
  phone: string;
  note: string;
}

interface AvailabilityState {
  key: string;
  slots: string[];
}

const EMPTY: FormState = {
  serviceId: "",
  barberId: "",
  date: "",
  time: "",
  name: "",
  phone: "",
  note: "",
};

const STEPS = ["Hizmet", "Berber", "Tarih & Saat", "Bilgiler"];

function formatDate(value: string) {
  if (!value) return "";
  return new Date(`${value}T12:00:00`).toLocaleDateString("tr-TR", {
    day: "numeric",
    month: "long",
    weekday: "long",
  });
}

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

export default function Reservation() {
  const [form, setForm] = useState<FormState>(EMPTY);
  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState(1);
  const [availability, setAvailability] = useState<AvailabilityState>({ key: "", slots: [] });
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});
  const [confirmed, setConfirmed] = useState<FormState | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const today = useMemo(() => getToday(), []);
  const availabilityKey = form.barberId && form.date ? `${form.barberId}:${form.date}` : "";
  const booked = availability.key === availabilityKey ? availability.slots : [];
  const loadingSlots = Boolean(availabilityKey && availability.key !== availabilityKey);

  useEffect(() => {
    if (!form.barberId || !form.date) return;

    let active = true;
    const key = `${form.barberId}:${form.date}`;
    void getAvailability(form.barberId, form.date).then((slots) => {
      if (active) setAvailability({ key, slots });
    });
    return () => {
      active = false;
    };
  }, [form.barberId, form.date]);

  const update = (key: keyof FormState, value: string) => {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
    setSubmitError("");
  };

  const updateDate = (date: string) => {
    setForm((current) => ({ ...current, date, time: "" }));
    setErrors((current) => ({ ...current, date: undefined, time: undefined }));
    setSubmitError("");
  };

  const validate = () => {
    const nextErrors: Partial<Record<keyof FormState, string>> = {};
    if (step === 0 && !form.serviceId) nextErrors.serviceId = "Lütfen bir hizmet seçin.";
    if (step === 1 && !form.barberId) nextErrors.barberId = "Lütfen bir berber seçin.";
    if (step === 2) {
      if (!form.date) nextErrors.date = "Lütfen tarih seçin.";
      if (!form.time) nextErrors.time = "Lütfen uygun bir saat seçin.";
    }
    if (step === 3) {
      if (form.name.trim().length < 2) nextErrors.name = "Ad soyad gerekli.";
      if (!form.phone.trim()) nextErrors.phone = "Telefon gerekli.";
      else if (!/^[0-9\s\-+()]{10,16}$/.test(form.phone.trim())) {
        nextErrors.phone = "Geçerli bir telefon numarası girin.";
      }
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const next = () => {
    if (!validate()) return;
    setDirection(1);
    setStep((current) => Math.min(current + 1, STEPS.length - 1));
  };

  const back = () => {
    setDirection(-1);
    setStep((current) => Math.max(current - 1, 0));
    setSubmitError("");
  };

  const submit = async () => {
    if (!validate() || submitting) return;
    setSubmitting(true);
    setSubmitError("");

    const result = await submitReservation(form);
    if (result.ok) {
      setConfirmed(form);
      setForm(EMPTY);
      setStep(0);
      setErrors({});
    } else if (result.conflict) {
      setSubmitError(result.error);
      setForm((current) => ({ ...current, time: "" }));
      setStep(2);
      if (form.barberId && form.date) {
        const slots = await getAvailability(form.barberId, form.date);
        setAvailability({ key: `${form.barberId}:${form.date}`, slots });
      }
    } else {
      setSubmitError(result.error);
    }
    setSubmitting(false);
  };

  const service = SERVICES.find((item) => item.id === form.serviceId);
  const barber = BARBERS.find((item) => item.id === form.barberId);
  const summary = [
    { label: "Hizmet", value: service?.name },
    { label: "Berber", value: barber?.bookingName },
    { label: "Tarih", value: form.date ? formatDate(form.date) : undefined },
    { label: "Saat", value: form.time },
  ];

  return (
    <section id="reservation" aria-labelledby="reservation-title" className="relative scroll-mt-20 overflow-hidden bg-ink py-24 sm:py-32 lg:py-40">
      <div aria-hidden="true" className="absolute -right-52 top-12 h-[34rem] w-[34rem] rounded-full bg-brass/[0.06] blur-[110px]" />
      <Container>
        <SectionHeading
          eyebrow="Online randevu"
          title="Koltuğunuzu"
          accent="dört adımda ayırın"
          description="Hizmetinizi, ekip üyesini ve uygun saati seçin. Dolu saatler randevu ekranında otomatik olarak kapanır."
        />

        <div className="mt-16 overflow-hidden border border-line bg-surface lg:mt-24">
          <AnimatePresence mode="wait">
            {confirmed ? (
              <motion.div
                key="success"
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.5, ease: EASE }}
                className="px-5 py-16 text-center sm:px-12 sm:py-20"
                role="status"
                aria-live="polite"
              >
                <div className="mx-auto grid h-16 w-16 place-items-center border border-brass/50 bg-brass/10 text-2xl text-brass" aria-hidden="true">✓</div>
                <h2 className="mt-7 font-display text-4xl font-medium text-bone">Randevunuz alındı</h2>
                <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-muted">
                  Teşekkürler{confirmed.name ? `, ${confirmed.name.split(" ")[0]}` : ""}. Randevunuzu onaylamak için sizinle iletişime geçeceğiz.
                </p>

                <dl className="mx-auto mt-9 grid max-w-3xl grid-cols-2 gap-px overflow-hidden border border-line bg-line sm:grid-cols-4">
                  {[
                    { label: "Hizmet", value: SERVICES.find((item) => item.id === confirmed.serviceId)?.name },
                    { label: "Berber", value: BARBERS.find((item) => item.id === confirmed.barberId)?.bookingName },
                    { label: "Tarih", value: formatDate(confirmed.date) },
                    { label: "Saat", value: confirmed.time },
                  ].map((item) => (
                    <div key={item.label} className="bg-surface p-4 sm:p-5">
                      <dt className="text-[0.6rem] font-bold uppercase tracking-[0.18em] text-faint">{item.label}</dt>
                      <dd className="mt-2 text-sm font-medium text-bone">{item.value}</dd>
                    </div>
                  ))}
                </dl>

                <button
                  type="button"
                  onClick={() => {
                    setConfirmed(null);
                    setSubmitError("");
                  }}
                  className="mt-9 min-h-12 border border-line-2 px-6 text-xs font-bold uppercase tracking-[0.16em] text-bone transition-colors hover:border-brass hover:text-brass"
                >
                  Yeni randevu oluştur
                </button>
              </motion.div>
            ) : (
              <motion.div key="flow" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="grid lg:grid-cols-[0.76fr_1.24fr]">
                <aside className="flex flex-col border-b border-line bg-ink-2 p-6 sm:p-9 lg:border-b-0 lg:border-r lg:p-10">
                  <div>
                    <p className="eyebrow">Randevu özeti</p>
                    <p className="mt-3 text-sm leading-6 text-muted">Seçimleriniz ilerledikçe bu alanda görünür.</p>
                  </div>

                  <dl className="mt-8 divide-y divide-line border-y border-line">
                    {summary.map((row) => (
                      <div key={row.label} className="flex items-start justify-between gap-5 py-4">
                        <dt className="text-[0.62rem] font-bold uppercase tracking-[0.18em] text-faint">{row.label}</dt>
                        <dd className={`max-w-[65%] text-right text-sm font-medium ${row.value ? "text-bone" : "text-faint/45"}`}>{row.value || "—"}</dd>
                      </div>
                    ))}
                  </dl>

                  <div className="mt-7 lg:mt-auto lg:pt-12">
                    <div className="flex items-end justify-between border-t border-line pt-5">
                      <span className="text-xs font-bold uppercase tracking-[0.16em] text-muted">Toplam</span>
                      <span className="font-display text-3xl font-semibold text-brass">{service ? `₺${service.price}` : "—"}</span>
                    </div>
                    <p className="mt-4 text-xs leading-5 text-faint">Randevu talebiniz kaydedilir; işletme onayı için sizinle iletişime geçilir.</p>
                  </div>
                </aside>

                <form
                  onSubmit={(event) => {
                    event.preventDefault();
                    void submit();
                  }}
                  className="p-6 sm:p-9 lg:p-10"
                  noValidate
                >
                  <ol aria-label="Randevu adımları" className="flex items-center">
                    {STEPS.map((label, index) => (
                      <li key={label} className="flex flex-1 items-center last:flex-none">
                        <div className="flex items-center gap-2">
                          <span
                            aria-current={index === step ? "step" : undefined}
                            className={`grid h-8 w-8 shrink-0 place-items-center border text-xs font-bold transition-colors ${
                              index < step ? "border-brass bg-brass text-ink" : index === step ? "border-brass text-brass" : "border-line text-faint"
                            }`}
                          >
                            {index < step ? "✓" : index + 1}
                          </span>
                          <span className={`hidden text-[0.64rem] font-bold uppercase tracking-[0.12em] sm:block ${index === step ? "text-bone" : "text-faint"}`}>{label}</span>
                        </div>
                        {index < STEPS.length - 1 && (
                          <span className="mx-2 h-px flex-1 overflow-hidden bg-line sm:mx-3" aria-hidden="true">
                            <span className={`block h-full origin-left bg-brass transition-transform duration-500 ${index < step ? "scale-x-100" : "scale-x-0"}`} />
                          </span>
                        )}
                      </li>
                    ))}
                  </ol>

                  <div className="mt-10 min-h-[21rem]">
                    <AnimatePresence mode="wait" custom={direction}>
                      <motion.div
                        key={step}
                        custom={direction}
                        initial={{ opacity: 0, x: direction * 28 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: direction * -28 }}
                        transition={{ duration: 0.34, ease: EASE }}
                      >
                        {step === 0 && (
                          <div>
                            <StepTitle title="Hizmet seçin" subtitle="İhtiyacınıza uygun hizmeti belirleyin." />
                            <div className="grid gap-3 sm:grid-cols-2">
                              {SERVICES.map((item) => (
                                <OptionCard
                                  key={item.id}
                                  active={form.serviceId === item.id}
                                  onClick={() => update("serviceId", item.id)}
                                  ariaLabel={`${item.name}, ${item.duration} dakika, ${item.price} TL`}
                                >
                                  <div className="flex items-start justify-between gap-4 pr-7">
                                    <span className="text-sm font-semibold text-bone">{item.name}</span>
                                    <span className="shrink-0 font-display text-base font-semibold text-brass">₺{item.price}</span>
                                  </div>
                                  <p className="mt-2 text-xs leading-5 text-muted">{item.description}</p>
                                  <span className="mt-3 inline-block text-[0.63rem] font-bold uppercase tracking-[0.15em] text-faint">{item.duration} dakika</span>
                                </OptionCard>
                              ))}
                            </div>
                            <FieldError id="service-error" message={errors.serviceId} />
                          </div>
                        )}

                        {step === 1 && (
                          <div>
                            <StepTitle title="Berber seçin" subtitle="Sizi karşılayacak ekip üyesini belirleyin." />
                            <div className="grid gap-3 sm:grid-cols-3">
                              {BARBERS.map((item) => (
                                <OptionCard
                                  key={item.id}
                                  active={form.barberId === item.id}
                                  onClick={() => update("barberId", item.id)}
                                  ariaLabel={item.bookingName}
                                >
                                  <span className="relative block h-24 overflow-hidden bg-ink">
                                    <Image
                                      src={item.image}
                                      alt=""
                                      fill
                                      sizes="(max-width: 639px) 100vw, 25vw"
                                      className="object-cover object-[50%_30%]"
                                    />
                                  </span>
                                  <span className="mt-3 block text-sm font-semibold text-bone">{item.bookingName}</span>
                                  <span className="mt-1 block text-xs text-faint">{item.title}</span>
                                </OptionCard>
                              ))}
                            </div>
                            <FieldError id="barber-error" message={errors.barberId} />
                          </div>
                        )}

                        {step === 2 && (
                          <div>
                            <StepTitle title="Tarih ve saat" subtitle={barber ? `${barber.bookingName} için uygun bir zaman seçin.` : "Tarih ve saati belirleyin."} />
                            <label htmlFor="reservation-date" className="mb-2 block text-[0.64rem] font-bold uppercase tracking-[0.16em] text-faint">Tarih</label>
                            <input
                              id="reservation-date"
                              type="date"
                              value={form.date}
                              min={today}
                              onChange={(event) => updateDate(event.target.value)}
                              aria-invalid={Boolean(errors.date)}
                              aria-describedby={errors.date ? "date-error" : undefined}
                              className="input sm:max-w-64"
                            />
                            <FieldError id="date-error" message={errors.date} />

                            {form.date && (
                              <div className="mt-7">
                                <div className="mb-3 flex items-center justify-between gap-4">
                                  <span className="text-[0.64rem] font-bold uppercase tracking-[0.16em] text-faint">Uygun saatler</span>
                                  <span className="text-xs text-faint" aria-live="polite">{loadingSlots ? "Kontrol ediliyor…" : `${booked.length} saat dolu`}</span>
                                </div>
                                <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                                  {TIME_SLOTS.map((slot) => {
                                    const taken = booked.includes(slot);
                                    const active = form.time === slot;
                                    return (
                                      <button
                                        key={slot}
                                        type="button"
                                        disabled={taken || loadingSlots}
                                        aria-pressed={active}
                                        aria-label={`${slot}${taken ? ", dolu" : ", uygun"}`}
                                        onClick={() => update("time", slot)}
                                        className={`min-h-11 border px-2 py-2.5 text-sm font-semibold transition-colors ${
                                          taken || loadingSlots
                                            ? "border-line/60 bg-ink/35 text-faint/40"
                                            : active
                                              ? "border-brass bg-brass text-ink"
                                              : "border-line text-bone hover:border-brass/60 hover:text-brass"
                                        }`}
                                      >
                                        <span className={taken ? "line-through" : ""}>{slot}</span>
                                      </button>
                                    );
                                  })}
                                </div>
                                <FieldError id="time-error" message={errors.time} />
                              </div>
                            )}
                          </div>
                        )}

                        {step === 3 && (
                          <div>
                            <StepTitle title="Bilgileriniz" subtitle="Randevu onayı için size ulaşabileceğimiz bilgileri girin." />
                            <div className="grid gap-4 sm:grid-cols-2">
                              <Field label="Ad Soyad" htmlFor="reservation-name" error={errors.name} errorId="name-error">
                                <input
                                  id="reservation-name"
                                  type="text"
                                  value={form.name}
                                  onChange={(event) => update("name", event.target.value)}
                                  placeholder="Adınız ve soyadınız"
                                  autoComplete="name"
                                  maxLength={80}
                                  aria-invalid={Boolean(errors.name)}
                                  aria-describedby={errors.name ? "name-error" : undefined}
                                  className="input"
                                />
                              </Field>
                              <Field label="Telefon" htmlFor="reservation-phone" error={errors.phone} errorId="phone-error">
                                <input
                                  id="reservation-phone"
                                  type="tel"
                                  inputMode="tel"
                                  value={form.phone}
                                  onChange={(event) => update("phone", event.target.value)}
                                  placeholder="05xx xxx xx xx"
                                  autoComplete="tel"
                                  maxLength={16}
                                  aria-invalid={Boolean(errors.phone)}
                                  aria-describedby={errors.phone ? "phone-error" : undefined}
                                  className="input"
                                />
                              </Field>
                            </div>
                            <div className="mt-4">
                              <Field label="Not (isteğe bağlı)" htmlFor="reservation-note">
                                <textarea
                                  id="reservation-note"
                                  value={form.note}
                                  onChange={(event) => update("note", event.target.value)}
                                  rows={4}
                                  maxLength={400}
                                  placeholder="Özel bir isteğiniz varsa belirtebilirsiniz."
                                  className="input resize-none"
                                />
                              </Field>
                            </div>
                          </div>
                        )}
                      </motion.div>
                    </AnimatePresence>
                  </div>

                  <AnimatePresence>
                    {submitError && (
                      <motion.p
                        initial={{ opacity: 0, y: -6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        role="alert"
                        className="mt-6 border border-rose-500/30 bg-rose-500/[0.06] px-4 py-3 text-sm text-rose-300"
                      >
                        {submitError}
                      </motion.p>
                    )}
                  </AnimatePresence>

                  <div className="mt-8 flex items-center justify-between border-t border-line pt-6">
                    <button
                      type="button"
                      onClick={back}
                      disabled={step === 0 || submitting}
                      className="min-h-11 px-3 text-xs font-bold uppercase tracking-[0.14em] text-muted transition-colors enabled:hover:text-bone disabled:opacity-30"
                    >
                      Geri
                    </button>
                    {step < STEPS.length - 1 ? (
                      <button
                        type="button"
                        onClick={next}
                        className="inline-flex min-h-12 items-center gap-4 bg-brass px-7 text-xs font-bold uppercase tracking-[0.15em] text-ink transition-colors hover:bg-brass-2"
                      >
                        Devam <span aria-hidden="true">→</span>
                      </button>
                    ) : (
                      <button
                        type="submit"
                        disabled={submitting}
                        className="inline-flex min-h-12 items-center gap-3 bg-brass px-7 text-xs font-bold uppercase tracking-[0.15em] text-ink transition-colors hover:bg-brass-2 disabled:opacity-65"
                      >
                        {submitting && <span className="h-4 w-4 animate-spin rounded-full border-2 border-ink/25 border-t-ink" aria-hidden="true" />}
                        {submitting ? "Gönderiliyor…" : "Randevuyu tamamla"}
                      </button>
                    )}
                  </div>
                </form>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </Container>
    </section>
  );
}

function StepTitle({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="mb-6">
      <h3 className="font-display text-3xl font-medium text-bone">{title}</h3>
      <p className="mt-2 text-sm leading-6 text-muted">{subtitle}</p>
    </div>
  );
}

function OptionCard({
  active,
  onClick,
  ariaLabel,
  children,
}: {
  active: boolean;
  onClick: () => void;
  ariaLabel: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      aria-pressed={active}
      className={`relative border p-4 text-left transition-colors ${
        active ? "border-brass bg-brass/[0.07]" : "border-line bg-ink/25 hover:border-line-2 hover:bg-ink/45"
      }`}
    >
      {active && <span className="absolute right-3 top-3 z-10 grid h-5 w-5 place-items-center rounded-full bg-brass text-xs font-bold text-ink" aria-hidden="true">✓</span>}
      {children}
    </button>
  );
}

function Field({
  label,
  htmlFor,
  error,
  errorId,
  children,
}: {
  label: string;
  htmlFor: string;
  error?: string;
  errorId?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-2 block text-[0.64rem] font-bold uppercase tracking-[0.16em] text-faint">{label}</label>
      {children}
      <FieldError id={errorId} message={error} />
    </div>
  );
}

function FieldError({ id, message }: { id?: string; message?: string }) {
  return (
    <AnimatePresence>
      {message && (
        <motion.p
          id={id}
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          role="alert"
          className="mt-2 text-xs text-rose-400"
        >
          {message}
        </motion.p>
      )}
    </AnimatePresence>
  );
}
