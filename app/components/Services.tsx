"use client";

import { motion } from "framer-motion";
import type { Service, SiteContact } from "@/types";
import { whatsappHref } from "@/lib/contact";
import { EASE, viewportOnce } from "@/lib/motion";
import Container from "./ui/Container";
import SectionHeading from "./ui/SectionHeading";
import ServiceIcon from "./ServiceIcon";

function formatPrice(service: Service) {
  if (service.price !== null) return `${new Intl.NumberFormat("tr-TR").format(service.price)} TL`;
  return service.priceLabel || "Bilgi için iletişime geçin";
}

export default function Services({ services, contact }: { services: Service[]; contact: SiteContact }) {
  const visible = services.filter((service) => service.active && !service.archived).sort((a, b) => a.sortOrder - b.sortOrder);
  const active = visible.filter((service) => service.status === "active");
  const comingSoon = visible.filter((service) => service.status === "coming_soon");
  const whatsapp = whatsappHref(contact.whatsapp);

  return (
    <section id="services" className="relative scroll-mt-20 overflow-hidden bg-ink py-24 sm:py-32 lg:py-40">
      <div aria-hidden="true" className="absolute left-0 top-24 h-px w-[42vw] bg-gradient-to-r from-brass/60 to-transparent" />
      <Container>
        <div className="grid gap-8 lg:grid-cols-[1fr_auto] lg:items-end">
          <SectionHeading
            eyebrow="Hizmetler & Tarife"
            title="Bakım ritüelinizi"
            accent="kendiniz seçin"
            description="Studio Zenit hizmetleri; net fiyatlandırma, güçlü işçilik ve sade bir randevu deneyimi etrafında tasarlandı."
          />
          <a href="#reservation" className="group inline-flex w-fit items-center gap-5 border-b border-brass/60 pb-2 text-xs font-bold uppercase tracking-[0.18em] text-bone transition-colors hover:text-brass">
            Randevuya geç <span className="transition-transform group-hover:translate-x-1" aria-hidden="true">→</span>
          </a>
        </div>

        <motion.div initial="hidden" whileInView="show" viewport={viewportOnce} variants={{ show: { transition: { staggerChildren: 0.045 } } }} className="mt-16 grid gap-px bg-line md:grid-cols-2 xl:grid-cols-3">
          {active.map((service, index) => (
            <motion.article
              key={service.id}
              variants={{ hidden: { opacity: 0, y: 22 }, show: { opacity: 1, y: 0, transition: { duration: 0.58, ease: EASE } } }}
              className={`group relative min-h-[21rem] overflow-hidden p-6 sm:p-8 ${service.featured ? "md:col-span-2 xl:col-span-3 bg-bone text-ink" : "bg-surface text-bone hover:bg-surface-2"}`}
            >
              <ServiceIcon icon={service.icon} className={`absolute -right-4 -top-4 h-36 w-36 transition-all duration-700 group-hover:scale-105 ${service.featured ? "text-brass-deep/16" : "text-brass/10 group-hover:text-brass/16"}`} />
              <div className="relative flex items-start justify-between gap-6">
                <span className={`font-display text-lg italic ${service.featured ? "text-brass-deep" : "text-brass"}`}>{String(index + 1).padStart(2, "0")}</span>
                <span className={`grid h-11 w-11 place-items-center border ${service.featured ? "border-ink/15 text-brass-deep" : "border-line-2 text-brass"}`}>
                  <ServiceIcon icon={service.icon} className="h-6 w-6" />
                </span>
              </div>

              <div className={`relative ${service.featured ? "mt-10 grid gap-8 lg:grid-cols-[1.1fr_.9fr] lg:items-end" : "mt-12"}`}>
                <div>
                  {service.featured && <span className="inline-flex border border-brass-deep/35 px-3 py-1 text-[0.58rem] font-bold uppercase tracking-[0.2em] text-brass-deep">Zenit Signature</span>}
                  <h3 className={`mt-3 font-display font-medium leading-none tracking-[-0.025em] ${service.featured ? "text-[clamp(3rem,7vw,6.5rem)] text-ink" : "text-3xl text-bone"}`}>{service.name}</h3>
                  <p className={`mt-4 max-w-2xl text-sm leading-6 ${service.featured ? "text-[#5f5a52]" : "text-muted"}`}>{service.description}</p>
                </div>
                {service.packageItems?.length ? (
                  <ul className="grid grid-cols-2 gap-x-5 gap-y-3 border-t border-ink/15 pt-5 text-sm text-[#4f4a43] lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
                    {service.packageItems.map((item) => <li key={item} className="flex items-center gap-2"><span className="h-1.5 w-1.5 bg-brass-deep" />{item}</li>)}
                  </ul>
                ) : null}
              </div>

              <div className={`relative mt-8 flex flex-wrap items-end justify-between gap-4 border-t pt-5 ${service.featured ? "border-ink/15" : "border-line"}`}>
                <span className="text-[0.62rem] font-bold uppercase tracking-[0.18em] opacity-65">Hizmet bedeli</span>
                <span className={`text-right font-display font-semibold ${service.price === null ? "max-w-[14rem] text-xl" : service.featured ? "text-4xl" : "text-2xl"} ${service.featured ? "text-ink" : "text-brass"}`}>{formatPrice(service)}</span>
              </div>

              {service.whatsappOnly && whatsapp ? (
                <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="relative mt-5 inline-flex min-h-11 items-center gap-3 border border-emerald-500/35 px-4 text-[0.64rem] font-bold uppercase tracking-[0.16em] text-emerald-300 transition-colors hover:bg-emerald-500/10">
                  WhatsApp’tan fiyat alın <span aria-hidden="true">↗</span>
                </a>
              ) : null}
              <span aria-hidden="true" className={`absolute bottom-0 left-0 h-0.5 w-full origin-left scale-x-0 transition-transform duration-500 group-hover:scale-x-100 ${service.featured ? "bg-brass-deep" : "bg-brass"}`} />
            </motion.article>
          ))}
        </motion.div>

        {comingSoon.length > 0 && (
          <div className="mt-16 border-t border-line pt-10">
            <div className="flex flex-wrap items-end justify-between gap-5">
              <div>
                <p className="eyebrow">Zenit Next</p>
                <h3 className="mt-3 font-display text-3xl font-medium text-bone sm:text-4xl">Yakında Studio Zenit’te</h3>
              </div>
              <p className="max-w-lg text-sm leading-6 text-muted">Studio Zenit deneyimini genişletecek yeni servislerimiz hazırlık aşamasında. Detaylar hizmete açıldıklarında paylaşılacaktır.</p>
            </div>
            <div className="mt-8 grid gap-4 md:grid-cols-2">
              {comingSoon.map((service) => (
                <article key={service.id} className="group relative min-h-56 overflow-hidden border border-line bg-surface/70 p-7">
                  <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(circle_at_90%_15%,rgba(198,164,100,.13),transparent_42%)]" />
                  <ServiceIcon icon={service.icon} className="absolute -right-5 -top-5 h-40 w-40 text-brass/[0.07] blur-[0.2px]" />
                  <div className="relative flex items-start justify-between gap-4">
                    <span className="border border-brass/35 bg-brass/[0.08] px-3 py-1.5 text-[0.58rem] font-bold uppercase tracking-[0.2em] text-brass">{service.priceLabel || "Yakında"}</span>
                    <span className="grid h-10 w-10 place-items-center border border-line text-brass/70"><ServiceIcon icon={service.icon} className="h-5 w-5" /></span>
                  </div>
                  <div className="relative mt-12">
                    <h4 className="font-display text-3xl text-bone/85">{service.name}</h4>
                    <p className="mt-3 max-w-md text-sm leading-6 text-muted">{service.description}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}
      </Container>
    </section>
  );
}
