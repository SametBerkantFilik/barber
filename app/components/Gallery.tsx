"use client";

import Image from "next/image";
import { motion } from "framer-motion";
import { GALLERY_ITEMS } from "@/lib/data";
import { EASE, viewportOnce } from "@/lib/motion";
import Container from "./ui/Container";
import SectionHeading from "./ui/SectionHeading";

const LAYOUT = [
  "col-span-2 row-span-2 md:col-span-6 md:row-span-2",
  "col-span-2 md:col-span-3",
  "col-span-1 md:col-span-3",
  "col-span-1 md:col-span-6",
];

const POSITION = ["object-[50%_68%]", "object-center", "object-center", "object-center"];

export default function Gallery() {
  return (
    <section id="gallery" className="relative scroll-mt-20 overflow-hidden border-t border-line bg-ink-2 py-24 sm:py-32 lg:py-40">
      <Container>
        <div className="grid gap-8 lg:grid-cols-[1fr_0.72fr] lg:items-end">
          <SectionHeading
            eyebrow="Mekândan kareler"
            title="Işık değişir,"
            accent="karakter kalır"
            description="Salonun gündüz açıklığı ile akşamın daha sakin atmosferi, Studio Zenit’in iki farklı yüzünü gösterir."
          />
          <p className="max-w-md border-l border-brass/45 pl-5 text-sm leading-6 text-muted lg:justify-self-end">
            Buradaki tüm kareler Studio Zenit’in kendi mekânında çekildi; stok görsel kullanılmadı.
          </p>
        </div>

        <motion.div
          initial="hidden"
          whileInView="show"
          viewport={viewportOnce}
          variants={{ show: { transition: { staggerChildren: 0.08 } } }}
          className="mt-16 grid grid-cols-2 gap-3 [grid-auto-rows:13rem] sm:gap-5 sm:[grid-auto-rows:17rem] md:grid-cols-12 md:[grid-auto-rows:20rem] lg:mt-24 lg:[grid-auto-rows:24rem]"
        >
          {GALLERY_ITEMS.map((item, index) => (
            <motion.figure
              key={item.id}
              variants={{
                hidden: { opacity: 0, clipPath: "inset(0 0 18% 0)" },
                show: {
                  opacity: 1,
                  clipPath: "inset(0 0 0% 0)",
                  transition: { duration: 0.8, ease: EASE },
                },
              }}
              className={`group relative overflow-hidden bg-surface ${LAYOUT[index]}`}
            >
              <Image
                src={item.src}
                alt={item.alt}
                fill
                sizes={
                  index === 0
                    ? "(max-width: 767px) 100vw, 50vw"
                    : "(max-width: 767px) 50vw, 33vw"
                }
                className={`object-cover transition-transform duration-1000 ease-out group-hover:scale-[1.035] ${POSITION[index]}`}
              />
              <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-ink/85 via-transparent to-transparent" />
              <figcaption className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-4 sm:p-6">
                <div>
                  <p className="text-[0.56rem] font-bold uppercase tracking-[0.2em] text-brass sm:text-[0.62rem]">{item.tag}</p>
                  <p className="mt-1 font-display text-lg text-bone sm:text-2xl">{item.label}</p>
                </div>
                <span aria-hidden="true" className="hidden h-8 w-8 place-items-center border border-bone/25 text-sm text-bone sm:grid">↗</span>
              </figcaption>
              <span aria-hidden="true" className="absolute inset-0 ring-1 ring-inset ring-bone/10 transition-colors group-hover:ring-brass/50" />
            </motion.figure>
          ))}
        </motion.div>
      </Container>
    </section>
  );
}
