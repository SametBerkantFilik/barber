"use client";

import Image from "next/image";
import { motion } from "framer-motion";
import type { SiteContact, WorkingHours } from "@/types";
import { FEEDBACK_WHATSAPP_MESSAGE, whatsappHref } from "@/lib/contact";
import { EASE, viewportOnce } from "@/lib/motion";
import Container from "./ui/Container";

const DAYS: Array<[keyof WorkingHours, string]> = [
  ["monday", "Pazartesi"], ["tuesday", "Salı"], ["wednesday", "Çarşamba"], ["thursday", "Perşembe"], ["friday", "Cuma"], ["saturday", "Cumartesi"], ["sunday", "Pazar"],
];

export default function Contact({ contact, workingHours }: { contact: SiteContact; workingHours: WorkingHours }) {
  const info = [
    { label: "Adres", value: contact.address, href: contact.address && contact.mapsUrl ? contact.mapsUrl : undefined },
    { label: "Telefon", value: contact.phone, href: contact.phone ? `tel:${contact.phone.replace(/[^+\d]/g, "")}` : undefined },
    { label: "E-posta", value: contact.email, href: contact.email ? `mailto:${contact.email}` : undefined },
  ].filter((item) => item.value);
  const whatsapp = whatsappHref(contact.whatsapp);
  const feedback = whatsappHref(contact.whatsapp, FEEDBACK_WHATSAPP_MESSAGE);
  const hasDirectContact = info.length > 0 || Boolean(whatsapp || contact.instagram || contact.showWorkingHours);

  return (
    <section id="contact" aria-labelledby="contact-title" className="relative scroll-mt-20 overflow-hidden border-t border-line bg-ink-2 py-24 sm:py-32 lg:py-40">
      <Container>
        <div className="grid gap-12 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-6">
            <motion.div initial={{ opacity: 0, y: 14 }} whileInView={{ opacity: 1, y: 0 }} viewport={viewportOnce} transition={{ duration: 0.62, ease: EASE }} className="flex items-center gap-4">
              <span className="h-px w-10 bg-brass" aria-hidden="true" /><p className="eyebrow">İletişim</p>
            </motion.div>
            <motion.h2 id="contact-title" initial={{ opacity: 0, y: 22 }} whileInView={{ opacity: 1, y: 0 }} viewport={viewportOnce} transition={{ duration: 0.75, ease: EASE, delay: 0.08 }} className="mt-6 font-display text-[clamp(3.2rem,7vw,6.8rem)] font-medium leading-[0.88] tracking-[-0.045em] text-bone">Zenit’e <span className="font-normal italic text-brass">ulaşın.</span></motion.h2>
            <motion.p initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={viewportOnce} transition={{ duration: 0.68, ease: EASE, delay: 0.14 }} className="mt-7 max-w-lg text-base leading-7 text-muted">Randevu, yerinde tıraş fiyatlandırması ve diğer sorularınız için iletişim kanallarımızı kullanabilirsiniz.</motion.p>

            {hasDirectContact ? (
              <motion.div initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={viewportOnce} transition={{ duration: 0.7, ease: EASE, delay: 0.2 }} className="mt-10 border-t border-line">
                {info.map((item) => <div key={item.label} className="grid gap-2 border-b border-line py-5 sm:grid-cols-[8rem_1fr]"><p className="text-[0.62rem] font-bold uppercase tracking-[0.18em] text-faint">{item.label}</p>{item.href ? <a href={item.href} target={item.label === "Adres" ? "_blank" : undefined} rel={item.label === "Adres" ? "noopener noreferrer" : undefined} className="whitespace-pre-line text-sm leading-6 text-bone transition-colors hover:text-brass">{item.value}</a> : <span className="whitespace-pre-line text-sm leading-6 text-bone">{item.value}</span>}</div>)}

                {contact.showWorkingHours && (
                  <div className="border-b border-line py-6">
                    <p className="text-[0.62rem] font-bold uppercase tracking-[0.18em] text-faint">Çalışma saatleri</p>
                    <dl className="mt-4 divide-y divide-line">
                      {DAYS.map(([key, label]) => <div key={key} className="flex justify-between gap-5 py-3 text-sm"><dt className="text-muted">{label}</dt><dd className="font-medium text-bone">{workingHours[key].enabled ? `${workingHours[key].open} – ${workingHours[key].close}` : "Kapalı"}</dd></div>)}
                    </dl>
                    <p className="mt-3 text-xs leading-5 text-faint">Özel gün ve tatil istisnaları randevu takviminde otomatik uygulanır.</p>
                  </div>
                )}

                <div className="mt-6 flex flex-wrap gap-3">
                  {whatsapp && <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center border border-emerald-500/40 px-5 text-xs font-bold uppercase tracking-[0.14em] text-emerald-300 transition-colors hover:bg-emerald-500/10">WhatsApp</a>}
                  {feedback && <a href={feedback} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center border border-line-2 px-5 text-xs font-bold uppercase tracking-[0.14em] text-bone transition-colors hover:border-brass hover:text-brass">Şikayet & Geri Bildirim</a>}
                  {contact.instagram && <a href={contact.instagram} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center border border-line-2 px-5 text-xs font-bold uppercase tracking-[0.14em] text-bone transition-colors hover:border-brass hover:text-brass">Instagram</a>}
                </div>
              </motion.div>
            ) : (
              <div className="mt-10 border border-line bg-surface/60 p-5 text-sm leading-6 text-muted">İletişim bilgilerimiz çok yakında burada yer alacak.</div>
            )}
          </div>

          <motion.div initial={{ opacity: 0, scale: 0.98 }} whileInView={{ opacity: 1, scale: 1 }} viewport={viewportOnce} transition={{ duration: 0.75, ease: EASE }} className="relative min-h-[30rem] overflow-hidden border border-line bg-surface lg:col-span-6">
            <Image src="/gunduz2.jpeg" alt="Studio Zenit salonunun gündüz görünümü" fill sizes="(max-width: 1023px) 100vw, 50vw" className="object-cover object-center" />
            <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-ink via-ink/35 to-ink/10" />
            <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8"><p className="eyebrow">Studio Zenit</p><p className="mt-3 max-w-md text-sm leading-6 text-bone-2">Studio Zenit’in salon atmosferinden bir kare.</p></div>
          </motion.div>
        </div>
      </Container>
    </section>
  );
}
