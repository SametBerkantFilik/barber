"use client";

import { useEffect } from "react";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main id="main-content" className="grid min-h-screen place-items-center bg-ink px-5 text-center">
      <div className="max-w-xl">
        <p className="eyebrow">Beklenmeyen hata</p>
        <h1 className="mt-6 font-display text-5xl font-medium text-bone sm:text-7xl">Sayfayı yükleyemedik.</h1>
        <p className="mx-auto mt-5 max-w-md text-sm leading-6 text-muted">Kısa bir süre sonra yeniden deneyebilir veya ana sayfaya dönebilirsiniz.</p>
        <button type="button" onClick={reset} className="mt-8 min-h-12 bg-brass px-7 text-xs font-bold uppercase tracking-[0.16em] text-ink">
          Yeniden dene
        </button>
      </div>
    </main>
  );
}
