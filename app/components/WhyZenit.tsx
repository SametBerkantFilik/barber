"use client";

import { motion } from "framer-motion";
import { EASE, viewportOnce } from "@/lib/motion";
import Container from "./ui/Container";

const REASONS = [
  {
    number: "01",
    title: "Önce dinleriz",
    text: "İstediğiniz görünümü ve günlük kullanımınızı netleştirmeden işleme başlamayız.",
  },
  {
    number: "02",
    title: "Detayı takip ederiz",
    text: "Form, geçişler ve sakal çizgileri aynı görünümün parçaları olarak ele alınır.",
  },
  {
    number: "03",
    title: "Zamanı planlarız",
    text: "Online randevu akışı, hizmet ve ekip seçimini daha gelmeden netleştirir.",
  },
];

export default function WhyZenit() {
  return (
    <section aria-labelledby="why-title" className="relative overflow-hidden bg-bone py-24 text-ink sm:py-32 lg:py-40">
      <Container>
        <div className="grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20">
          <div>
            <motion.p
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={viewportOnce}
              transition={{ duration: 0.6, ease: EASE }}
              className="eyebrow"
            >
              Neden Studio Zenit
            </motion.p>
            <motion.h2
              id="why-title"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={viewportOnce}
              transition={{ duration: 0.75, ease: EASE, delay: 0.08 }}
              className="mt-6 max-w-[9ch] font-display text-[clamp(3.2rem,7vw,7.4rem)] font-medium leading-[0.86] tracking-[-0.05em] text-ink"
            >
              Gösterişten önce <span className="font-normal italic text-brass-deep">iyi iş.</span>
            </motion.h2>
          </div>

          <div className="border-t border-ink/20">
            {REASONS.map((reason, index) => (
              <motion.article
                key={reason.number}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={viewportOnce}
                transition={{ duration: 0.65, ease: EASE, delay: index * 0.07 }}
                className="grid gap-4 border-b border-ink/20 py-7 sm:grid-cols-[4rem_0.85fr_1.15fr] sm:items-start sm:gap-7 sm:py-9"
              >
                <span className="font-display text-lg italic text-brass-deep">{reason.number}</span>
                <h3 className="text-lg font-semibold text-ink">{reason.title}</h3>
                <p className="text-sm leading-6 text-[#625d55]">{reason.text}</p>
              </motion.article>
            ))}

            <motion.a
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={viewportOnce}
              transition={{ duration: 0.65, ease: EASE, delay: 0.18 }}
              href="#reservation"
              className="group mt-9 inline-flex min-h-12 items-center gap-6 bg-ink px-7 text-xs font-bold uppercase tracking-[0.18em] text-bone transition-colors hover:bg-brass-deep"
            >
              Randevunuzu planlayın
              <span className="transition-transform group-hover:translate-x-1" aria-hidden="true">→</span>
            </motion.a>
          </div>
        </div>
      </Container>
    </section>
  );
}
