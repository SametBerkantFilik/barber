"use client";

import Image from "next/image";
import { motion } from "framer-motion";
import { EASE, viewportOnce } from "@/lib/motion";
import Container from "./ui/Container";
import ServiceIcon from "./ServiceIcon";

export default function CareSpaces() {
  return (
    <section id="experience" className="relative scroll-mt-20 overflow-hidden border-y border-line bg-ink-2 py-24 sm:py-32 lg:py-40">
      <div aria-hidden="true" className="absolute right-0 top-0 h-full w-1/3 bg-[radial-gradient(circle_at_100%_30%,rgba(198,164,100,0.12),transparent_64%)]" />
      <Container>
        <div className="grid gap-12 lg:grid-cols-12 lg:gap-16">
          <motion.div initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={viewportOnce} transition={{ duration: 0.7, ease: EASE }} className="lg:col-span-5">
            <p className="eyebrow">Bakım alanları</p>
            <h2 className="mt-6 text-balance font-display text-[clamp(3rem,6vw,6rem)] font-medium leading-[0.9] tracking-[-0.04em] text-bone">Kesimin ötesinde <span className="font-normal italic text-brass">tam bakım.</span></h2>
            <p className="mt-7 max-w-lg text-pretty text-base leading-7 text-muted">Studio Zenit deneyimi; saç ve sakal hizmetlerini, ayrı bakım alanlarıyla tamamlayan daha bütünlüklü bir yapıya genişliyor.</p>
          </motion.div>
          <div className="grid gap-5 sm:grid-cols-2 lg:col-span-7">
            <motion.article initial={{ opacity: 0, x: 18 }} whileInView={{ opacity: 1, x: 0 }} viewport={viewportOnce} transition={{ duration: 0.75, ease: EASE }} className="group relative min-h-[32rem] overflow-hidden border border-line bg-surface">
              <Image src="/yikama.jpeg" alt="Studio Zenit bakım alanından bir detay" fill sizes="(max-width: 1023px) 100vw, 35vw" className="object-cover transition-transform duration-1000 group-hover:scale-[1.025]" />
              <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/30 to-ink/10" />
              <div className="absolute inset-x-0 bottom-0 p-6">
                <span className="grid h-11 w-11 place-items-center border border-bone/20 bg-ink/35 text-brass backdrop-blur-sm"><ServiceIcon icon="hand" className="h-6 w-6" /></span>
                <p className="mt-5 text-[0.6rem] font-bold uppercase tracking-[0.2em] text-brass">Bakım alanı</p>
                <h3 className="mt-2 font-display text-4xl text-bone">Manikür & Pedikür</h3>
                <p className="mt-3 max-w-sm text-sm leading-6 text-bone-2">El ve ayak bakım hizmetlerinin Studio Zenit deneyimine entegre edildiği özel bakım alanı.</p>
              </div>
            </motion.article>
            <motion.article initial={{ opacity: 0, x: 18 }} whileInView={{ opacity: 1, x: 0 }} viewport={viewportOnce} transition={{ duration: 0.75, ease: EASE, delay: 0.08 }} className="relative min-h-[32rem] overflow-hidden border border-line bg-[radial-gradient(circle_at_65%_30%,rgba(198,164,100,.16),transparent_32%),linear-gradient(145deg,#171719,#0e0e10)] p-6">
              <div aria-hidden="true" className="absolute inset-6 border border-brass/10" />
              <ServiceIcon icon="face" className="absolute right-[-3rem] top-10 h-64 w-64 text-brass/[0.08]" />
              <div className="relative flex h-full flex-col justify-between">
                <div className="flex items-center justify-between"><span className="grid h-11 w-11 place-items-center border border-line-2 text-brass"><ServiceIcon icon="face" className="h-6 w-6" /></span><span className="border border-line px-3 py-1 text-[0.58rem] font-bold uppercase tracking-[0.18em] text-faint">Görsel yakında</span></div>
                <div className="mt-auto pt-32">
                  <p className="text-[0.6rem] font-bold uppercase tracking-[0.2em] text-brass">Yeni alan</p>
                  <h3 className="mt-2 font-display text-4xl text-bone">Cilt Bakım Odası</h3>
                  <p className="mt-3 max-w-sm text-sm leading-6 text-muted">Cilt bakım hizmetleri için ayrılan özel alan, daha sakin ve odaklı bir bakım deneyimi sunmak üzere hazırlanıyor.</p>
                </div>
              </div>
            </motion.article>
          </div>
        </div>
      </Container>
    </section>
  );
}
