"use client";

import { motion } from "framer-motion";
import { SERVICES } from "@/lib/data";
import { EASE, viewportOnce } from "@/lib/motion";
import Container from "./ui/Container";
import SectionHeading from "./ui/SectionHeading";

const GRID = [
  "lg:col-span-7",
  "lg:col-span-5",
  "lg:col-span-3",
  "lg:col-span-3",
  "lg:col-span-3",
  "lg:col-span-3",
];

export default function Services() {
  return (
    <section id="services" className="relative scroll-mt-20 overflow-hidden bg-ink py-24 sm:py-32 lg:py-40">
      <div aria-hidden="true" className="absolute left-0 top-24 h-px w-[42vw] bg-gradient-to-r from-brass/60 to-transparent" />
      <Container>
        <div className="grid gap-8 lg:grid-cols-[1fr_auto] lg:items-end">
          <SectionHeading
            eyebrow="Hizmetler"
            title="İhtiyacın kadar,"
            accent="gerektiği kadar"
            description="Mevcut hizmet menüsünü sade tuttuk: ne alacağınız, ne kadar süreceği ve fiyatı tek bakışta anlaşılır."
          />
          <a
            href="#reservation"
            className="group inline-flex w-fit items-center gap-5 border-b border-brass/60 pb-2 text-xs font-bold uppercase tracking-[0.18em] text-bone transition-colors hover:text-brass"
          >
            Randevuya geç
            <span className="transition-transform group-hover:translate-x-1" aria-hidden="true">→</span>
          </a>
        </div>

        <motion.div
          initial="hidden"
          whileInView="show"
          viewport={viewportOnce}
          variants={{ show: { transition: { staggerChildren: 0.07 } } }}
          className="mt-16 grid gap-px bg-line lg:grid-cols-12"
        >
          {SERVICES.map((service, index) => {
            const featured = index === 0;
            return (
              <motion.article
                key={service.id}
                variants={{
                  hidden: { opacity: 0, y: 22 },
                  show: { opacity: 1, y: 0, transition: { duration: 0.62, ease: EASE } },
                }}
                className={`group relative min-h-64 overflow-hidden p-6 sm:p-8 ${GRID[index]} ${
                  featured ? "bg-bone text-ink lg:min-h-[25rem]" : "bg-surface text-bone hover:bg-surface-2"
                }`}
              >
                <div className="flex items-start justify-between gap-6">
                  <span className={`font-display text-lg italic ${featured ? "text-brass-deep" : "text-brass"}`}>
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span className={`text-[0.62rem] font-bold uppercase tracking-[0.2em] ${featured ? "text-[#6b6459]" : "text-faint"}`}>
                    {service.duration} dakika
                  </span>
                </div>

                <div className={featured ? "mt-16 max-w-2xl lg:mt-24" : "mt-12"}>
                  <h3
                    className={`font-display font-medium leading-none tracking-[-0.025em] ${
                      featured ? "text-[clamp(2.8rem,6vw,5.8rem)] text-ink" : "text-3xl text-bone"
                    }`}
                  >
                    {service.name}
                  </h3>
                  <p className={`mt-4 max-w-xl text-sm leading-6 ${featured ? "text-[#5f5a52]" : "text-muted"}`}>
                    {service.description}
                  </p>
                </div>

                <div className={`mt-8 flex items-end justify-between border-t pt-5 ${featured ? "border-ink/15" : "border-line"}`}>
                  <span className="text-[0.62rem] font-bold uppercase tracking-[0.18em] opacity-65">Hizmet bedeli</span>
                  <span className={`font-display text-2xl font-semibold ${featured ? "text-ink" : "text-brass"}`}>
                    ₺{service.price}
                  </span>
                </div>

                <span
                  aria-hidden="true"
                  className={`absolute bottom-0 left-0 h-0.5 w-full origin-left scale-x-0 transition-transform duration-500 group-hover:scale-x-100 ${
                    featured ? "bg-brass-deep" : "bg-brass"
                  }`}
                />
              </motion.article>
            );
          })}
        </motion.div>
      </Container>
    </section>
  );
}
