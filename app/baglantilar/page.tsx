import type { Metadata } from "next";
import Link from "next/link";

const pageUrl = "https://kuaforstudiozenit.com/baglantilar";

export const metadata: Metadata = {
  title: "Bağlantılar",
  description: "Studio Zenit web sitesi, randevu, sosyal medya ve yol tarifi bağlantıları.",
  alternates: { canonical: pageUrl },
  openGraph: {
    title: "Studio Zenit | Bağlantılar",
    description: "Randevu alın, bizi takip edin veya yol tarifi alın.",
    url: pageUrl,
    type: "website",
    locale: "tr_TR",
    siteName: "Studio Zenit",
  },
};

const links = [
  {
    name: "Instagram",
    detail: "@studiozenitt",
    href: "https://www.instagram.com/studiozenitt/",
  },
  {
    name: "TikTok",
    detail: "@studio.zenit0",
    href: "https://www.tiktok.com/@studio.zenit0",
  },
  {
    name: "Google Maps",
    detail: "Konum ve yol tarifi",
    href: "https://maps.app.goo.gl/iazjvGeZBs9EgcuT7?g_st=iw",
  },
] as const;

export default function BaglantilarPage() {
  return (
    <main id="main-content" className="flex min-h-dvh items-center justify-center bg-ink px-5 py-12 text-bone sm:px-8 sm:py-16">
      <div className="w-full max-w-[460px]">
        <header className="mb-9 text-center sm:mb-10">
          <div aria-hidden="true" className="mx-auto grid h-16 w-16 place-items-center border border-brass/55 font-display text-4xl italic text-brass">
            Z
          </div>
          <h1 className="mt-6 font-display text-4xl font-medium tracking-tight text-bone sm:text-5xl">
            Studio Zenit
          </h1>
          <p className="mt-3 text-sm leading-6 text-muted">Saç, sakal ve kişisel bakım stüdyosu</p>
        </header>

        <nav aria-label="Studio Zenit bağlantıları" className="space-y-3">
          <Link
            href="/"
            className="group flex min-h-[78px] items-center justify-between gap-4 border border-brass bg-brass px-5 py-4 text-ink transition-colors hover:bg-brass-2 focus-visible:outline-brass-2"
          >
            <div>
              <span className="block text-base font-semibold">Web sitesi</span>
              <span className="mt-0.5 block text-sm text-ink/75">Online randevu ve hizmetler</span>
            </div>
            <span aria-hidden="true" className="text-xl transition-transform group-hover:translate-x-0.5">→</span>
          </Link>
          {links.map((link) => (
            <a
              key={link.name}
              href={link.href}
              className="group flex min-h-[78px] items-center justify-between gap-4 border border-line-2 bg-surface px-5 py-4 transition-colors hover:border-brass/70 hover:bg-surface-2"
            >
              <div>
                <span className="block text-base font-semibold text-bone">{link.name}</span>
                <span className="mt-0.5 block text-sm text-muted">{link.detail}</span>
              </div>
              <span aria-hidden="true" className="text-xl text-brass transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5">↗</span>
            </a>
          ))}
        </nav>
        <footer className="mt-9 border-t border-line pt-5 text-center text-xs tracking-wide text-muted">
          kuaforstudiozenit.com
        </footer>
      </div>
    </main>
  );
}
