import Link from "next/link";
import type { SiteContact } from "@/types";
import Container from "./ui/Container";

const LINKS = [
  { href: "#studio", label: "Studio" }, { href: "#services", label: "Hizmetler" }, { href: "#team", label: "Ekip" }, { href: "#gallery", label: "Galeri" }, { href: "#reservation", label: "Randevu" }, { href: "#contact", label: "İletişim" },
];

export default function Footer({ contact }: { contact: SiteContact }) {
  return (
    <footer className="border-t border-line bg-ink py-12 sm:py-16">
      <Container>
        <div className="grid gap-10 md:grid-cols-[1fr_auto] md:items-start">
          <div className="max-w-md">
            <a href="#top" aria-label="Studio Zenit ana sayfa" className="inline-flex items-center gap-3"><span className="grid h-10 w-10 place-items-center border border-brass/55 font-display text-xl italic text-brass">Z</span><span><span className="block text-[0.58rem] font-semibold uppercase tracking-[0.42em] text-muted">Studio</span><span className="mt-1 block text-sm font-bold uppercase tracking-[0.32em] text-bone">Zenit</span></span></a>
            <p className="mt-5 text-sm leading-6 text-muted">Saç, sakal ve kişisel bakım hizmetlerini tek bir premium deneyimde bir araya getiren Studio Zenit.</p>
            {contact.address && <p className="mt-4 whitespace-pre-line text-xs leading-5 text-faint">{contact.address}</p>}
          </div>
          <nav aria-label="Alt menü" className="grid grid-cols-2 gap-x-8 gap-y-3 sm:grid-cols-3">{LINKS.map((link) => <a key={link.href} href={link.href} className="text-xs font-semibold uppercase tracking-[0.14em] text-muted transition-colors hover:text-brass">{link.label}</a>)}</nav>
        </div>
        <div className="mt-12 flex flex-col gap-4 border-t border-line pt-6 text-xs text-faint sm:flex-row sm:items-center sm:justify-between"><div className="flex flex-wrap items-center gap-x-4 gap-y-2"><p>© {new Date().getFullYear()} Studio Zenit. Tüm hakları saklıdır.</p><Link href="/kvkk" className="transition-colors hover:text-brass">Randevu KVKK Aydınlatma Metni</Link></div><span>Ahmet Gözübüyük · Kurucu / Berber</span></div>
      </Container>
    </footer>
  );
}
