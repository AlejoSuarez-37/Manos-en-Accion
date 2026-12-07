"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { getFocusAreas, type PublicFocusArea } from "@/lib/focus-areas";

export default function FocusAreasSection() {
  const [areas, setAreas] = useState<PublicFocusArea[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );

  useEffect(() => {
    let cancelled = false;

    getFocusAreas()
      .then((data) => {
        if (cancelled) return;
        setAreas(data);
        setStatus("ready");
      })
      .catch(() => {
        if (!cancelled) setStatus("error");
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <section
      id="ejes-de-accion"
      aria-labelledby="focus-areas-heading"
      className="scroll-mt-24 lg:scroll-mt-32"
    >
      <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-brand-blue">
            <SparkIcon className="h-4 w-4 text-brand-blue" />
            Ejes de acción
          </span>
          <h2
            id="focus-areas-heading"
            className="mt-4 font-serif text-4xl leading-[1.05] text-foreground sm:text-5xl lg:whitespace-nowrap"
          >
            Programas que abren puertas.
          </h2>
        </div>
      </div>

      {status === "loading" && <SkeletonGrid />}

      {status === "error" && (
        <p className="mt-10 text-sm text-brand-blue-dark">
          No pudimos cargar los ejes de acción.
        </p>
      )}

      {status === "ready" && areas.length === 0 && (
        <p className="mt-10 text-sm text-brand-blue-dark">
          Todavía no hay ejes de acción publicados.
        </p>
      )}

      {status === "ready" && areas.length > 0 && (
        <div className="mt-10 grid grid-cols-1 gap-x-10 gap-y-14 sm:grid-cols-2 lg:grid-cols-4">
          {areas.map((area) => (
            <FocusAreaCard key={area.id} area={area} />
          ))}
        </div>
      )}
    </section>
  );
}

function FocusAreaCard({ area }: { area: PublicFocusArea }) {
  return (
    <article className="flex flex-col items-center text-center">
      <Link
        href={`/ejes/${area.id}`}
        aria-label={`Eje de acción: ${area.name}`}
        className="group relative aspect-square w-28 overflow-hidden rounded-full border-2 border-line bg-tint transition-colors hover:border-brand-blue focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2 focus-visible:ring-offset-focus-areas sm:w-32"
      >
        <span className="absolute inset-0 flex items-center justify-center">
          <SparkIcon className="h-10 w-10 text-brand-blue/15" />
        </span>
        <Image
          src={area.imageUrl}
          alt=""
          fill
          sizes="(max-width: 640px) 112px, 128px"
          className="object-cover transition-transform duration-300 group-hover:scale-105"
        />
      </Link>

      <h3 className="mt-4 font-serif text-xl leading-snug text-foreground">
        <Link
          href={`/ejes/${area.id}`}
          className="transition-colors hover:text-brand-blue focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2 focus-visible:ring-offset-focus-areas"
        >
          {area.name}
        </Link>
      </h3>

      {area.workshops.length > 0 ? (
        <div className="mt-4 flex flex-col items-center gap-1.5">
          {area.workshops.map((workshop) => (
            <Link
              key={workshop.id}
              href={`/ejes/${area.id}#taller-${workshop.id}`}
              className="rounded-sm text-sm leading-relaxed text-brand-blue-dark underline-offset-4 transition-colors hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2 focus-visible:ring-offset-focus-areas"
            >
              {workshop.title}
            </Link>
          ))}
        </div>
      ) : (
        <p className="mt-4 text-sm text-brand-blue-dark">
          Todavía no hay talleres en este eje.
        </p>
      )}
    </article>
  );
}

function SkeletonGrid() {
  return (
    <div className="mt-10 grid grid-cols-1 gap-x-10 gap-y-14 sm:grid-cols-2 lg:grid-cols-4">
      {[0, 1, 2, 3].map((index) => (
        <div key={index} className="flex animate-pulse flex-col items-center">
          <div className="aspect-square w-28 rounded-full bg-tint sm:w-32" />
          <div className="mt-4 h-6 w-32 rounded bg-foreground/10" />
          <div className="mt-4 h-4 w-24 rounded bg-foreground/10" />
          <div className="mt-2 h-4 w-28 rounded bg-foreground/10" />
        </div>
      ))}
    </div>
  );
}

function SparkIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6 5.6 18.4" />
    </svg>
  );
}
