"use client";

import Image from "next/image";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { useRef } from "react";
import { EASE } from "@/lib/motion";
import Container from "./ui/Container";

const PRINCIPLES = [
  { index: "01", title: "Planlı randevu", text: "Saatinizi seçin, sıranızı beklemeyin." },
  { index: "02", title: "Kişiye göre kesim", text: "Yüz ve saç yapısına göre net form." },
  { index: "03", title: "Bakım odağı", text: "Kesimden son dokunuşa tutarlı süreç." },
];

export default function Hero() {
  const ref = useRef<HTMLElement>(null);
  const reducedMotion = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end start"],
  });
  const imageY = useTransform(scrollYProgress, [0, 1], [0, 90]);
  const copyY = useTransform(scrollYProgress, [0, 1], [0, 38]);
  const copyOpacity = useTransform(scrollYProgress, [0, 0.76], [1, 0]);

  return (
    <section
      id="top"
      ref={ref}
      aria-labelledby="hero-title"
      className="relative isolate min-h-[100svh] overflow-hidden border-b border-line"
    >
      <motion.div
        aria-hidden="true"
        style={{ y: reducedMotion ? 0 : imageY }}
        className="absolute inset-0 -z-20 md:left-[42%]"
      >
        <Image
          src="/los.jpeg"
          alt=""
          fill
          preload
          sizes="(max-width: 767px) 100vw, 58vw"
          className="object-cover object-[50%_69%] md:object-[48%_64%]"
        />
      </motion.div>

      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgba(11,11,12,0.98)_0%,rgba(11,11,12,0.92)_38%,rgba(11,11,12,0.34)_72%,rgba(11,11,12,0.2)_100%)] max-md:bg-[linear-gradient(180deg,rgba(11,11,12,0.92)_0%,rgba(11,11,12,0.72)_46%,rgba(11,11,12,0.98)_88%)]"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_76%_40%,transparent_0%,rgba(11,11,12,0.05)_28%,rgba(11,11,12,0.72)_100%)]"
      />
      <div aria-hidden="true" className="absolute inset-x-0 top-20 h-px bg-line" />
      <div aria-hidden="true" className="absolute bottom-0 left-[8vw] top-20 hidden w-px bg-line lg:block" />

      <Container className="relative flex min-h-[100svh] flex-col pb-8 pt-32 sm:pb-10 sm:pt-40">
        <motion.div
          style={{ y: reducedMotion ? 0 : copyY, opacity: reducedMotion ? 1 : copyOpacity }}
          className="my-auto max-w-3xl pb-14 md:max-w-[48rem] md:pb-20"
        >
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, ease: EASE }}
            className="flex items-center gap-4"
          >
            <span className="h-px w-12 bg-brass" aria-hidden="true" />
            <p className="eyebrow">Studio Zenit · Erkek Bakımı</p>
          </motion.div>

          <h1
            id="hero-title"
            className="mt-7 max-w-[12ch] font-display text-[clamp(3.8rem,9.6vw,9.4rem)] font-medium leading-[0.81] tracking-[-0.055em] text-bone"
          >
            <motion.span
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.85, ease: EASE, delay: 0.08 }}
              className="block"
            >
              Kesim net.
            </motion.span>
            <motion.span
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.85, ease: EASE, delay: 0.18 }}
              className="block pl-[0.55em] font-normal italic text-brass sm:pl-[0.85em]"
            >
              Duruş sana ait.
            </motion.span>
          </h1>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, ease: EASE, delay: 0.32 }}
            className="mt-8 grid max-w-2xl gap-7 border-l border-brass/60 pl-5 sm:grid-cols-[1fr_auto] sm:items-end sm:pl-7"
          >
            <p className="max-w-xl text-pretty text-base leading-7 text-bone-2 sm:text-lg">
              Saç ve sakal bakımını aceleye bırakmadan; net iletişim, kontrollü işçilik ve planlı bir randevu akışıyla ele alıyoruz.
            </p>
            <span className="hidden pb-1 text-[0.65rem] font-semibold uppercase tracking-[0.28em] text-muted sm:block">
              Ahmet Gözübüyük
            </span>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, ease: EASE, delay: 0.44 }}
            className="mt-9 flex flex-col gap-3 sm:flex-row"
          >
            <a
              href="#reservation"
              className="group inline-flex min-h-12 items-center justify-center gap-4 bg-brass px-7 py-3.5 text-sm font-bold uppercase tracking-[0.12em] text-ink transition-colors hover:bg-brass-2"
            >
              Randevu oluştur
              <span className="transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true">
                →
              </span>
            </a>
            <a
              href="#services"
              className="inline-flex min-h-12 items-center justify-center border border-bone/25 bg-ink/20 px-7 py-3.5 text-sm font-semibold uppercase tracking-[0.12em] text-bone backdrop-blur-sm transition-colors hover:border-brass/70 hover:text-brass"
            >
              Hizmetleri incele
            </a>
          </motion.div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: EASE, delay: 0.56 }}
          className="grid border-y border-line bg-ink/38 backdrop-blur-md sm:grid-cols-3"
        >
          {PRINCIPLES.map((item) => (
            <div
              key={item.index}
              className="grid grid-cols-[2.25rem_1fr] gap-3 border-line px-4 py-4 sm:border-r sm:px-5 sm:last:border-r-0"
            >
              <span className="font-display text-sm italic text-brass">{item.index}</span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-bone">{item.title}</p>
                <p className="mt-1 hidden text-xs leading-5 text-muted lg:block">{item.text}</p>
              </div>
            </div>
          ))}
        </motion.div>
      </Container>

      <div
        aria-hidden="true"
        className="absolute right-5 top-1/2 hidden -translate-y-1/2 items-center gap-4 xl:flex"
      >
        <span className="vertical-word text-[0.58rem] font-semibold uppercase tracking-[0.38em] text-bone/45">
          Scroll to discover
        </span>
        <span className="h-20 w-px bg-gradient-to-b from-brass to-transparent" />
      </div>
    </section>
  );
}
