"use client";

import Image from "next/image";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { useRef } from "react";
import { EASE, viewportOnce } from "@/lib/motion";
import Container from "./ui/Container";
import SectionHeading from "./ui/SectionHeading";

export default function Atelier() {
  const ref = useRef<HTMLElement>(null);
  const reducedMotion = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });
  const mainY = useTransform(scrollYProgress, [0, 1], [28, -28]);
  const detailY = useTransform(scrollYProgress, [0, 1], [-18, 34]);

  return (
    <section id="studio" ref={ref} className="relative scroll-mt-20 overflow-hidden bg-bone py-24 text-ink sm:py-32 lg:py-40">
      <div aria-hidden="true" className="absolute -right-24 top-8 font-display text-[18rem] leading-none text-ink/[0.035]">Z</div>
      <Container>
        <div className="grid gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:items-end">
          <SectionHeading
            tone="light"
            eyebrow="Studio"
            title="Mekânın ritmi,"
            accent="işçiliğin odağı"
          />
          <motion.p
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={viewportOnce}
            transition={{ duration: 0.7, ease: EASE, delay: 0.12 }}
            className="max-w-xl border-l border-brass-deep/50 pl-6 text-pretty text-base leading-7 text-[#5f5a52] lg:justify-self-end"
          >
            Aydınlık çalışma istasyonları, aynalar boyunca kurulan net görüş ve ferah bir salon akışı. Studio Zenit, dikkati dağıtmayan bir mekânda işe odaklanır.
          </motion.p>
        </div>

        <div className="mt-16 grid grid-cols-12 items-start gap-4 sm:gap-6 lg:mt-24">
          <motion.figure
            style={{ y: reducedMotion ? 0 : mainY }}
            initial={{ clipPath: "inset(0 0 100% 0)" }}
            whileInView={{ clipPath: "inset(0 0 0% 0)" }}
            viewport={viewportOnce}
            transition={{ duration: 1, ease: EASE }}
            className="image-sheen relative col-span-10 aspect-[3/4] overflow-hidden bg-[#c8c0b4] sm:col-span-7 sm:aspect-[4/5] lg:col-span-6 lg:col-start-2"
          >
            <Image
              src="/gunduz.jpeg"
              alt="Studio Zenit çalışma istasyonları ve berber koltukları"
              fill
              sizes="(max-width: 639px) 83vw, (max-width: 1023px) 58vw, 42vw"
              className="object-cover object-center transition-transform duration-1000 ease-out hover:scale-[1.025]"
            />
            <figcaption className="absolute bottom-0 left-0 bg-bone px-4 py-3 text-[0.63rem] font-bold uppercase tracking-[0.2em] text-ink sm:px-5">
              01 · Çalışma alanı
            </figcaption>
          </motion.figure>

          <motion.figure
            style={{ y: reducedMotion ? 0 : detailY }}
            initial={{ opacity: 0, x: 24 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={viewportOnce}
            transition={{ duration: 0.9, ease: EASE, delay: 0.14 }}
            className="relative col-span-9 col-start-4 mt-24 aspect-[4/5] overflow-hidden border-[10px] border-bone bg-[#c8c0b4] shadow-[0_28px_70px_rgba(35,29,20,0.18)] sm:col-span-5 sm:col-start-8 sm:mt-36 lg:col-span-4 lg:col-start-8 lg:mt-48"
          >
            <Image
              src="/gunduz2.jpeg"
              alt="Studio Zenit salonunun giriş yönünden gündüz görünümü"
              fill
              sizes="(max-width: 639px) 75vw, (max-width: 1023px) 42vw, 28vw"
              className="object-cover object-center transition-transform duration-1000 ease-out hover:scale-[1.03]"
            />
            <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/85 to-transparent px-4 pb-4 pt-12 text-[0.62rem] font-semibold uppercase tracking-[0.2em] text-bone">
              02 · Salon akışı
            </figcaption>
          </motion.figure>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={viewportOnce}
            transition={{ duration: 0.7, ease: EASE, delay: 0.2 }}
            className="col-span-12 mt-8 grid gap-5 border-t border-ink/15 pt-6 sm:col-span-5 sm:col-start-1 sm:mt-0 lg:col-span-3 lg:col-start-9 lg:mt-6"
          >
            <span className="font-display text-5xl italic text-brass-deep">“</span>
            <p className="font-display text-2xl leading-tight text-ink">
              İyi bir sonuç, doğru soruyla ve sakin bir başlangıçla gelir.
            </p>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#6f675c]">Studio Zenit yaklaşımı</p>
          </motion.div>
        </div>
      </Container>
    </section>
  );
}
