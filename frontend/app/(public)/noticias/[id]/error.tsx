"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function NewsDetailError({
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
    <div className="mx-auto w-full max-w-[1240px] px-5 py-14 lg:px-8 lg:py-20">
      <h1 className="font-serif text-3xl leading-tight text-foreground sm:text-4xl">
        No pudimos cargar esta noticia.
      </h1>
      <p className="mt-4 max-w-xl text-sm leading-relaxed text-muted">
        Ocurrió un problema inesperado. Podés intentar nuevamente o volver al
        listado de noticias.
      </p>

      <div className="mt-6 flex flex-wrap items-center gap-5">
        <button
          type="button"
          onClick={reset}
          className="inline-flex items-center rounded-full bg-brand-blue px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-blue-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2"
        >
          Intentar de nuevo
        </button>
        <Link
          href="/noticias"
          className="inline-flex text-sm font-semibold text-brand-blue transition-colors hover:text-brand-blue-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2"
        >
          Volver a noticias
        </Link>
      </div>
    </div>
  );
}
