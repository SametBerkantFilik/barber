"use client";

import Image from "next/image";
import { motion } from "framer-motion";
import { SITE } from "@/lib/site";
import { EASE, viewportOnce } from "@/lib/motion";
import Container from "./ui/Container";

export default function Contact() {
  const phone = SITE.contact.phone as string;
  const whatsapp = SITE.contact.whatsapp as string;
  const email = SITE.contact.email as string;
  const address = SITE.contact.address as string;
  const mapsUrl = SITE.contact.mapsUrl as string;
  const instagram = SITE.contact.instagram as string;

  const info = [
    {
      label: "Adres",
      value: address,
      href: address && mapsUrl ? mapsUrl : undefined,
    },
    {
      label: "Telefon",
      value: phone,
      href: phone ? `tel:${phone.replace(/[^+\d]/g, "")}` : undefined,
    },
    {
      label: "E-posta",
      value: email,
      href: email ? `mailto:${email}` : undefined,
    },
  ].filter((item) => item.value);

  const hasDirectContact = info.length > 0 || Boolean(whatsapp || instagram || SITE.hours.length);

  return (
    <section id="contact" aria-labelledby="contact-title" className="relative scroll-mt-20 overflow-hidden border-t border-line bg-ink-2 py-24 sm:py-32 lg:py-40">
      <Container>
        <div className="grid gap-12 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-6">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={viewportOnce}
              transition={{ duration: 0.62, ease: EASE }}
              className="flex items-center gap-4"
            >
              <span className="h-px w-10 bg-brass" aria-hidden="true" />
              <p className="eyebrow">İletişim</p>
            </motion.div>
            <motion.h2
              id="contact-title"
              initial={{ opacity: 0, y: 22 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={viewportOnce}
              transition={{ duration: 0.75, ease: EASE, delay: 0.08 }}
              className="mt-6 max-w-[10ch] font-display text-[clamp(3.4rem,7vw,7.5rem)] font-medium leading-[0.86] tracking-[-0.05em] text-bone"
            >
              Bir sonraki görünümünüzü <span className="font-normal italic text-brass">planlayalım.</span>
            </motion.h2>
            <motion.p
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={viewportOnce}
              transition={{ duration: 0.7, ease: EASE, delay: 0.16 }}
              className="mt-7 max-w-lg text-pretty text-base leading-7 text-muted"
            >
              Hizmetinizi, ekip üyesini ve uygun saati online randevu ekranından seçebilirsiniz.
            </motion.p>
            <motion.a
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={viewportOnce}
              transition={{ duration: 0.65, ease: EASE, delay: 0.22 }}
              href="#reservation"
              className="group mt-9 inline-flex min-h-13 items-center gap-6 bg-brass px-7 text-xs font-bold uppercase tracking-[0.16em] text-ink transition-colors hover:bg-brass-2"
            >
              Randevu oluştur
              <span className="transition-transform group-hover:translate-x-1" aria-hidden="true">→</span>
            </motion.a>
          </div>

          <div className="lg:col-span-5 lg:col-start-8">
            {hasDirectContact ? (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={viewportOnce}
                transition={{ duration: 0.75, ease: EASE }}
                className="border-t border-line"
              >
                {info.map((item) => (
                  <div key={item.label} className="grid gap-2 border-b border-line py-6 sm:grid-cols-[7rem_1fr] sm:gap-5">
                    <span className="text-[0.62rem] font-bold uppercase tracking-[0.18em] text-faint">{item.label}</span>
                    {item.href ? (
                      <a href={item.href} target={item.href.startsWith("http") ? "_blank" : undefined} rel={item.href.startsWith("http") ? "noopener noreferrer" : undefined} className="whitespace-pre-line text-sm leading-6 text-bone transition-colors hover:text-brass">
                        {item.value}
                      </a>
                    ) : (
                      <span className="whitespace-pre-line text-sm leading-6 text-bone">{item.value}</span>
                    )}
                  </div>
                ))}

                {SITE.hours.length > 0 && (
                  <div className="border-b border-line py-6">
                    <p className="text-[0.62rem] font-bold uppercase tracking-[0.18em] text-faint">Çalışma saatleri</p>
                    <dl className="mt-4 divide-y divide-line">
                      {SITE.hours.map((item) => (
                        <div key={item.day} className="flex justify-between gap-5 py-3 text-sm">
                          <dt className="text-muted">{item.day}</dt>
                          <dd className="font-medium text-bone">{item.time}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                )}

                <div className="mt-6 flex flex-wrap gap-3">
                  {whatsapp && (
                    <a href={`https://wa.me/${whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center border border-emerald-500/40 px-5 text-xs font-bold uppercase tracking-[0.14em] text-emerald-300 transition-colors hover:bg-emerald-500/10">
                      WhatsApp
                    </a>
                  )}
                  {instagram && (
                    <a href={instagram} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center border border-line-2 px-5 text-xs font-bold uppercase tracking-[0.14em] text-bone transition-colors hover:border-brass hover:text-brass">
                      Instagram
                    </a>
                  )}
                </div>
              </motion.div>
            ) : (
              <motion.div
                initial={{ opacity: 0, scale: 0.98 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={viewportOnce}
                transition={{ duration: 0.75, ease: EASE }}
                className="relative min-h-[28rem] overflow-hidden border border-line bg-surface"
              >
                <Image
                  src="/gunduz2.jpeg"
                  alt="Studio Zenit salonunun gündüz görünümü"
                  fill
                  sizes="(max-width: 1023px) 100vw, 42vw"
                  className="object-cover object-center"
                />
                <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-ink via-ink/45 to-ink/10" />
                <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8">
                  <p className="eyebrow">Yayın öncesi bilgi</p>
                  <p className="mt-3 max-w-md text-sm leading-6 text-bone-2">
                    Adres, telefon, WhatsApp ve çalışma saatleri doğrulandığında bu alanda gösterilecek. Hiçbir iletişim bilgisi varsayılmadı.
                  </p>
                </div>
              </motion.div>
            )}
          </div>
        </div>
      </Container>
    </section>
  );
}
