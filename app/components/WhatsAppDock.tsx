import type { SiteContact } from "@/types";
import { whatsappHref } from "@/lib/contact";

export default function WhatsAppDock({ contact }: { contact: SiteContact }) {
  const href = whatsappHref(contact.whatsapp);
  if (!href) return null;
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" aria-label="Studio Zenit ile WhatsApp üzerinden iletişime geç" className="fixed bottom-5 right-5 z-40 inline-flex min-h-12 items-center gap-3 border border-emerald-400/35 bg-ink/90 px-4 text-[0.65rem] font-bold uppercase tracking-[0.16em] text-emerald-300 shadow-[0_16px_45px_rgba(0,0,0,.35)] backdrop-blur-xl transition-transform hover:-translate-y-0.5 sm:bottom-7 sm:right-7">
      <span className="relative grid h-6 w-6 place-items-center rounded-full border border-emerald-400/50"><span className="h-2 w-2 rounded-full bg-emerald-300" /></span>
      <span className="hidden sm:inline">WhatsApp</span>
    </a>
  );
}
