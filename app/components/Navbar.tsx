"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { EASE } from "@/lib/motion";

const LINKS = [
  { id: "studio", href: "#studio", label: "Studio" },
  { id: "services", href: "#services", label: "Hizmetler" },
  { id: "experience", href: "#experience", label: "Deneyim" },
  { id: "team", href: "#team", label: "Ekip" },
  { id: "gallery", href: "#gallery", label: "Galeri" },
  { id: "contact", href: "#contact", label: "İletişim" },
];

function Wordmark({ onClick }: { onClick?: () => void }) {
  return (
    <a href="#top" onClick={onClick} aria-label="Studio Zenit ana sayfa" className="group flex items-center gap-3">
      <span className="grid h-9 w-9 place-items-center border border-brass/55 font-display text-lg italic text-brass transition-colors group-hover:bg-brass group-hover:text-ink">
        Z
      </span>
      <span className="leading-none">
        <span className="block text-[0.58rem] font-semibold uppercase tracking-[0.42em] text-muted">Studio</span>
        <span className="mt-1 block text-sm font-bold uppercase tracking-[0.32em] text-bone">Zenit</span>
      </span>
    </a>
  );
}

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState("");
  const menuRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 28);
    const frame = window.requestAnimationFrame(onScroll);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  useEffect(() => {
    const sections = LINKS.map((link) => document.getElementById(link.id)).filter(
      (section): section is HTMLElement => Boolean(section),
    );
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible) setActive(visible.target.id);
      },
      { rootMargin: "-28% 0px -60%", threshold: [0.05, 0.25, 0.55] },
    );
    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!open) return;

    const previouslyFocused = document.activeElement as HTMLElement | null;
    const menu = menuRef.current;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        return;
      }
      if (event.key !== "Tab" || !menu) return;

      const focusable = Array.from(
        menu.querySelectorAll<HTMLElement>('a[href], button:not([disabled])'),
      );
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", onKeyDown);
      previouslyFocused?.focus();
    };
  }, [open]);

  return (
    <>
      <motion.header
        initial={{ y: -72, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.7, ease: EASE }}
        className={`fixed inset-x-0 top-0 z-50 border-b transition-all duration-500 ${
          scrolled ? "border-line bg-ink/92 shadow-[0_12px_35px_rgba(0,0,0,0.18)] backdrop-blur-xl" : "border-transparent bg-transparent"
        }`}
      >
        <nav aria-label="Ana menü" className="mx-auto flex h-20 max-w-[1440px] items-center justify-between px-5 sm:px-8 lg:px-12">
          <Wordmark />

          <div className="hidden items-center gap-5 lg:flex xl:gap-8">
            {LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                aria-current={active === link.id ? "location" : undefined}
                className={`group relative py-2 text-[0.68rem] font-semibold uppercase tracking-[0.18em] transition-colors ${
                  active === link.id ? "text-bone" : "text-muted hover:text-bone"
                }`}
              >
                {link.label}
                <span
                  aria-hidden="true"
                  className={`absolute inset-x-0 -bottom-0.5 h-px origin-left bg-brass transition-transform duration-300 ${
                    active === link.id ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"
                  }`}
                />
              </a>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <a
              href="#reservation"
              className="hidden min-h-11 items-center border border-brass/70 px-5 text-[0.68rem] font-bold uppercase tracking-[0.16em] text-bone transition-colors hover:bg-brass hover:text-ink sm:inline-flex"
            >
              Randevu al
            </a>
            <button
              type="button"
              onClick={() => setOpen(true)}
              aria-label="Menüyü aç"
              aria-expanded={open}
              aria-controls="mobile-menu"
              className="grid h-11 w-11 place-items-center border border-line-2 text-bone transition-colors hover:border-brass hover:text-brass lg:hidden"
            >
              <span className="flex flex-col gap-1.5" aria-hidden="true">
                <span className="h-px w-5 bg-current" />
                <span className="h-px w-5 bg-current" />
              </span>
            </button>
          </div>
        </nav>
      </motion.header>

      <AnimatePresence>
        {open && (
          <motion.div
            id="mobile-menu"
            ref={menuRef}
            role="dialog"
            aria-modal="true"
            aria-label="Mobil menü"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.26 }}
            className="fixed inset-0 z-[70] overflow-y-auto bg-ink/98 backdrop-blur-xl lg:hidden"
          >
            <div className="flex h-20 items-center justify-between border-b border-line px-5 sm:px-8">
              <Wordmark onClick={() => setOpen(false)} />
              <button
                ref={closeRef}
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Menüyü kapat"
                className="grid h-11 w-11 place-items-center border border-line-2 text-bone hover:border-brass hover:text-brass"
              >
                <span aria-hidden="true" className="text-2xl font-light">×</span>
              </button>
            </div>

            <div className="mx-auto flex min-h-[calc(100svh-5rem)] max-w-2xl flex-col px-5 py-10 sm:px-8">
              <p className="eyebrow">Menü</p>
              <nav aria-label="Mobil ana menü" className="mt-8 flex flex-col border-t border-line">
                {LINKS.map((link, index) => (
                  <motion.a
                    key={link.href}
                    href={link.href}
                    onClick={() => setOpen(false)}
                    initial={{ opacity: 0, x: -16 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.04 * index + 0.08, ease: EASE }}
                    className="group flex items-center justify-between border-b border-line py-4 font-display text-[clamp(2rem,9vw,3.6rem)] leading-none text-bone"
                  >
                    {link.label}
                    <span className="text-base text-brass transition-transform group-hover:translate-x-1" aria-hidden="true">↗</span>
                  </motion.a>
                ))}
              </nav>
              <a
                href="#reservation"
                onClick={() => setOpen(false)}
                className="mt-10 inline-flex min-h-13 items-center justify-center bg-brass px-7 text-sm font-bold uppercase tracking-[0.15em] text-ink"
              >
                Randevu oluştur
              </a>
              <p className="mt-auto pt-12 text-xs uppercase tracking-[0.24em] text-faint">
                Studio Zenit · Ahmet Gözübüyük
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
