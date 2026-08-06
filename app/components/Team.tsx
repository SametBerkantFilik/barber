"use client";

import Image from "next/image";
import { motion } from "framer-motion";
import { BARBERS } from "@/lib/data";
import { EASE, viewportOnce } from "@/lib/motion";
import Container from "./ui/Container";
import SectionHeading from "./ui/SectionHeading";

const CARD_LAYOUT = [
  "md:col-span-6",
  "md:col-span-3 md:mt-20",
  "md:col-span-3 md:mt-8",
];

export default function Team() {
  return (
    <section id="team" className="relative scroll-mt-20 overflow-hidden bg-ink py-24 sm:py-32 lg:py-40">
      <Container>
        <div className="grid gap-8 lg:grid-cols-[1fr_0.7fr] lg:items-end">
          <SectionHeading
            eyebrow="Ekip"
            title="Koltuğun arkasında"
            accent="gerçek insanlar"
            description="Studio Zenit ekibi; her randevuda aynı özenli yaklaşımı ve net iletişimi sürdürmek için birlikte çalışır."
          />
          <p className="max-w-md border-t border-line pt-5 text-sm leading-6 text-muted lg:justify-self-end">
            Kurucu ve berber Ahmet Gözübüyük ile Studio Zenit ekibi, hizmet seçiminize göre sizi karşılar.
          </p>
        </div>

        <motion.div
          initial="hidden"
          whileInView="show"
          viewport={viewportOnce}
          variants={{ show: { transition: { staggerChildren: 0.1 } } }}
          className="mt-16 grid gap-5 md:grid-cols-12 md:items-start lg:mt-24"
        >
          {BARBERS.map((barber, index) => (
            <motion.article
              key={barber.id}
              variants={{
                hidden: { opacity: 0, y: 30 },
                show: { opacity: 1, y: 0, transition: { duration: 0.78, ease: EASE } },
              }}
              className={`group ${CARD_LAYOUT[index]}`}
            >
              <div className={`relative overflow-hidden bg-surface ${index === 0 ? "h-[34rem] sm:h-[44rem]" : "h-[32rem] sm:h-[38rem] md:h-[34rem] lg:h-[42rem]"}`}>
                <Image
                  src={barber.image}
                  alt={barber.imageAlt}
                  fill
                  sizes={index === 0 ? "(max-width: 767px) 100vw, 50vw" : "(max-width: 767px) 100vw, 25vw"}
                  className={`object-cover transition-transform duration-1000 ease-out group-hover:scale-[1.035] ${
                    index === 2 ? "object-[50%_24%]" : "object-[50%_34%]"
                  }`}
                />
                <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-ink via-ink/5 to-transparent" />
                <div aria-hidden="true" className="absolute inset-0 ring-1 ring-inset ring-bone/10 transition-colors group-hover:ring-brass/45" />

                <span className="absolute left-5 top-5 border border-bone/25 bg-ink/40 px-3 py-1.5 text-[0.6rem] font-bold uppercase tracking-[0.22em] text-bone backdrop-blur-sm">
                  {String(index + 1).padStart(2, "0")}
                </span>

                <div className="absolute inset-x-0 bottom-0 p-6 sm:p-7">
                  <p className="text-[0.62rem] font-bold uppercase tracking-[0.22em] text-brass">{barber.title}</p>
                  <h3 className={`mt-2 font-display font-medium leading-none tracking-[-0.025em] text-bone ${index === 0 ? "text-4xl sm:text-6xl" : "text-3xl"}`}>
                    {barber.name}
                  </h3>
                  <a
                    href="#reservation"
                    className="mt-5 inline-flex items-center gap-3 border-b border-bone/35 pb-1 text-[0.66rem] font-bold uppercase tracking-[0.16em] text-bone transition-colors hover:border-brass hover:text-brass"
                  >
                    Randevuda seç
                    <span aria-hidden="true">→</span>
                  </a>
                </div>
              </div>
            </motion.article>
          ))}
        </motion.div>
      </Container>
    </section>
  );
}
