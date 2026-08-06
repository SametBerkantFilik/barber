"use client";

import Image from "next/image";
import { motion } from "framer-motion";
import { EASE, viewportOnce } from "@/lib/motion";
import Container from "./ui/Container";

const STEPS = [
  { number: "01", title: "Ayrı bakım alanı", text: "Yıkama ve bakım adımları ana salonun hareketinden ayrılır." },
  { number: "02", title: "Kontrollü geçiş", text: "Kesim öncesi hazırlık ve son dokunuş aynı akışta ilerler." },
  { number: "03", title: "Rahat tempo", text: "Bakım bölümü, işlemi aceleye getirmeden tamamlamak için tasarlanmıştır." },
];

export default function WashExperience() {
  return (
    <section id="experience" className="relative scroll-mt-20 overflow-hidden border-y border-line bg-ink-2 py-24 sm:py-32 lg:py-40">
      <div aria-hidden="true" className="absolute right-0 top-0 h-full w-1/3 bg-[radial-gradient(circle_at_100%_30%,rgba(198,164,100,0.12),transparent_64%)]" />
      <Container>
        <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-16">
          <motion.figure
            initial={{ clipPath: "inset(0 100% 0 0)" }}
            whileInView={{ clipPath: "inset(0 0% 0 0)" }}
            viewport={viewportOnce}
            transition={{ duration: 1, ease: EASE }}
            className="relative aspect-[4/5] overflow-hidden bg-surface lg:col-span-6 lg:aspect-[5/6]"
          >
            <Image
              src="/yikama.jpeg"
              alt="Studio Zenit saç yıkama ve bakım alanı"
              fill
              sizes="(max-width: 1023px) 100vw, 50vw"
              className="object-cover object-center transition-transform duration-1000 ease-out hover:scale-[1.025]"
            />
            <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-ink/55 via-transparent to-transparent" />
            <figcaption className="absolute bottom-5 left-5 border-l border-brass pl-4 text-[0.63rem] font-bold uppercase tracking-[0.22em] text-bone">
              Bakım alanı
            </figcaption>
          </motion.figure>

          <div className="lg:col-span-5 lg:col-start-8">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={viewportOnce}
              transition={{ duration: 0.65, ease: EASE }}
              className="flex items-center gap-4"
            >
              <span className="h-px w-10 bg-brass" aria-hidden="true" />
              <p className="eyebrow">Bakım deneyimi</p>
            </motion.div>
            <motion.h2
              initial={{ opacity: 0, y: 22 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={viewportOnce}
              transition={{ duration: 0.75, ease: EASE, delay: 0.08 }}
              className="mt-6 text-balance font-display text-[clamp(3rem,6vw,6.25rem)] font-medium leading-[0.9] tracking-[-0.04em] text-bone"
            >
              Bakım, kesimden <span className="font-normal italic text-brass">önce başlar.</span>
            </motion.h2>
            <motion.p
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={viewportOnce}
              transition={{ duration: 0.7, ease: EASE, delay: 0.16 }}
              className="mt-7 max-w-lg text-pretty text-base leading-7 text-muted"
            >
              Saç yıkama alanı yalnızca bir ara durak değil; hizmetin hazırlık, rahatlama ve bitiş adımlarını bir araya getiren ayrı bir bölüm.
            </motion.p>

            <div className="mt-10 border-t border-line">
              {STEPS.map((step, index) => (
                <motion.div
                  key={step.number}
                  initial={{ opacity: 0, x: 16 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={viewportOnce}
                  transition={{ duration: 0.6, ease: EASE, delay: 0.08 * index }}
                  className="grid grid-cols-[2.4rem_1fr] gap-4 border-b border-line py-5"
                >
                  <span className="font-display text-sm italic text-brass">{step.number}</span>
                  <div>
                    <h3 className="text-sm font-semibold uppercase tracking-[0.1em] text-bone">{step.title}</h3>
                    <p className="mt-2 text-sm leading-6 text-muted">{step.text}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
