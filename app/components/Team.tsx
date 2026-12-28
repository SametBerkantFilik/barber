"use client";

import Image from "next/image";
import { motion } from "framer-motion";
import type { Barber } from "@/types";
import { EASE, viewportOnce } from "@/lib/motion";
import Container from "./ui/Container";
import SectionHeading from "./ui/SectionHeading";

const ABOUT_LABELS = [
  ["experience", "Deneyim"],
  ["specialties", "Uzmanlık"],
  ["services", "Hizmetler"],
  ["style", "Çalışma tarzı"],
  ["bio", "Kısa biyografi"],
] as const;

export default function Team({ barbers }: { barbers: Barber[] }) {
  const visible = barbers.filter((barber) => barber.active && !barber.archived);
  return (
    <section id="team" className="relative scroll-mt-20 overflow-hidden bg-ink py-24 sm:py-32 lg:py-40">
      <Container>
        <div className="grid gap-8 lg:grid-cols-[1fr_0.7fr] lg:items-end">
          <SectionHeading eyebrow="Ekibimiz" title="Koltuğun arkasında" accent="Studio Zenit ekibi" description="Ekibimizi; deneyim, uzmanlık ve çalışma yaklaşımıyla daha yakından tanıyın." />
          <p className="max-w-md border-t border-line pt-5 text-sm leading-6 text-muted lg:justify-self-end">Studio Zenit ekibi, kesimden bakıma kadar her detayda aynı hizmet standardını sürdürür.</p>
        </div>

        <motion.div initial="hidden" whileInView="show" viewport={viewportOnce} variants={{ show: { transition: { staggerChildren: 0.08 } } }} className="mt-16 grid gap-5 lg:mt-24 lg:grid-cols-3">
          {visible.map((barber, index) => {
            const details = ABOUT_LABELS.filter(([key]) => barber.about[key].trim());
            return (
              <motion.article key={barber.id} variants={{ hidden: { opacity: 0, y: 30 }, show: { opacity: 1, y: 0, transition: { duration: 0.72, ease: EASE } } }} className={index === 0 ? "lg:col-span-1" : ""}>
                <div className="group relative h-[34rem] overflow-hidden bg-surface sm:h-[40rem]">
                  {barber.image ? <Image src={barber.image} alt={barber.imageAlt || barber.name} fill sizes="(max-width: 1023px) 100vw, 33vw" className={`object-cover transition-transform duration-1000 ease-out group-hover:scale-[1.035] ${index === 2 ? "object-[50%_24%]" : "object-[50%_34%]"}`} /> : <div className="absolute inset-0 grid place-items-center bg-[radial-gradient(circle_at_50%_30%,rgba(198,164,100,.12),transparent_42%)]"><span className="font-display text-7xl italic text-brass/35">Z</span></div>}
                  <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-ink via-ink/5 to-transparent" />
                  <span className="absolute left-5 top-5 border border-bone/25 bg-ink/40 px-3 py-1.5 text-[0.6rem] font-bold uppercase tracking-[0.22em] text-bone backdrop-blur-sm">{String(index + 1).padStart(2, "0")}</span>
                  <div className="absolute inset-x-0 bottom-0 p-6 sm:p-7">
                    <p className="text-[0.62rem] font-bold uppercase tracking-[0.22em] text-brass">{barber.title}</p>
                    <h3 className="mt-2 font-display text-4xl font-medium leading-none tracking-[-0.025em] text-bone">{barber.name}</h3>
                    <a href="#reservation" className="mt-5 inline-flex items-center gap-3 border-b border-bone/35 pb-1 text-[0.66rem] font-bold uppercase tracking-[0.16em] text-bone transition-colors hover:border-brass hover:text-brass">Randevuya geç <span aria-hidden="true">→</span></a>
                  </div>
                </div>
                <div className="border border-t-0 border-line bg-surface/70 p-6">
                  <div className="flex items-center justify-between gap-4"><p className="eyebrow">Hakkında</p><span className="text-[0.6rem] uppercase tracking-[0.16em] text-faint">Profil</span></div>
                  {details.length ? (
                    <dl className="mt-5 divide-y divide-line border-t border-line">
                      {details.map(([key, label]) => <div key={key} className="grid gap-1 py-3"><dt className="text-[0.58rem] font-bold uppercase tracking-[0.16em] text-faint">{label}</dt><dd className="text-sm leading-6 text-bone-2">{barber.about[key]}</dd></div>)}
                    </dl>
                  ) : (
                    <p className="mt-4 text-sm leading-6 text-muted">Profil detayları yakında eklenecek.</p>
                  )}
                </div>
              </motion.article>
            );
          })}
        </motion.div>
      </Container>
    </section>
  );
}
