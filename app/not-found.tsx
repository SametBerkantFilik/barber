import Link from "next/link";

export default function NotFound() {
  return (
    <main id="main-content" className="grid min-h-screen place-items-center bg-ink px-5 text-center">
      <div className="max-w-xl">
        <p className="eyebrow">404 · Sayfa bulunamadı</p>
        <h1 className="mt-6 font-display text-6xl font-medium text-bone sm:text-8xl">Yanlış bir yola geldiniz.</h1>
        <p className="mx-auto mt-5 max-w-md text-sm leading-6 text-muted">Aradığınız sayfa kaldırılmış veya adresi değişmiş olabilir.</p>
        <Link href="/" className="mt-8 inline-flex min-h-12 items-center bg-brass px-7 text-xs font-bold uppercase tracking-[0.16em] text-ink">
          Ana sayfaya dön
        </Link>
      </div>
    </main>
  );
}
