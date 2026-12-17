"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ApiError } from "@/lib/api";
import {
  getFocusArea,
  getWorkshop,
  resolveWorkshopId,
  type PublicFocusArea,
  type PublicWorkshop,
} from "@/lib/focus-areas";
import WorkshopDetailSkeleton from "./WorkshopDetailSkeleton";

type Status = "loading" | "ready" | "not-found" | "error";

export default function WorkshopDetail({
  workshopId,
}: {
  workshopId: string;
}) {
  const [workshop, setWorkshop] = useState<PublicWorkshop | null>(null);
  const [area, setArea] = useState<PublicFocusArea | null>(null);
  const [status, setStatus] = useState<Status>("loading");

  useEffect(() => {
    let cancelled = false;

    resolveWorkshopId(workshopId)
      .then((resolvedId) => getWorkshop(resolvedId))
      .then((data) => {
        if (cancelled) return;

        setWorkshop(data);
        setStatus("ready");

        getFocusArea(data.focusAreaId)
          .then((areaData) => {
            if (!cancelled) setArea(areaData);
          })
          .catch(() => {
            if (!cancelled) setArea(null);
          });
      })
      .catch((error) => {
        if (cancelled) return;

        setStatus(
          error instanceof ApiError && error.status === 404
            ? "not-found"
            : "error",
        );
      });

    return () => {
      cancelled = true;
    };
  }, [workshopId]);

  if (status === "loading") {
    return <WorkshopDetailSkeleton />;
  }

  if (status === "not-found") {
    return <StatusMessage title="No encontramos este taller." />;
  }

  if (status === "error") {
    return <StatusMessage title="No pudimos cargar este taller." />;
  }

  if (!workshop) return null;

  const backHref = area ? `/ejes/${area.id}` : "/#ejes-de-accion";
  const backLabel = area ? `Volver a ${area.name}` : "Volver a ejes de acción";
  const related =
    area?.workshops.filter((item) => item.id !== workshop.id) ?? [];

  return (
    <>
      <div className="mx-auto w-full max-w-[1240px] px-5 py-14 lg:px-8 lg:py-20">
        <article aria-labelledby="workshop-title">
          <Link
            href={backHref}
            className="inline-flex items-center gap-2 text-sm font-semibold text-foreground transition-colors hover:text-brand-blue focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-4"
          >
            <ArrowLeftIcon className="h-4 w-4" />
            {backLabel}
          </Link>

          <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,440px)_1fr] lg:items-start lg:gap-12">
            <div className="relative aspect-square overflow-hidden rounded-3xl border border-line bg-tint">
              <Image
                src={workshop.imageUrl}
                alt={workshop.title}
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 440px"
                className="object-cover"
              />
            </div>

            <div>
              {area && (
                <Link
                  href={`/ejes/${area.id}`}
                  className="inline-flex items-center rounded-full bg-tint px-3 py-1 text-xs font-semibold text-brand-blue transition-colors hover:text-brand-blue-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2"
                >
                  {area.name}
                </Link>
              )}

              <h1
                id="workshop-title"
                className="mt-5 max-w-3xl font-serif text-4xl leading-[1.05] text-foreground sm:text-5xl lg:text-6xl"
              >
                {workshop.title}
              </h1>

              <p className="mt-5 max-w-2xl text-base leading-relaxed text-muted">
                {workshop.description}
              </p>

              {workshop.pdfUrl && (
                <div className="mt-8 flex flex-col items-start gap-1.5">
                  <a
                    href={workshop.pdfUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={workshop.pdfName ?? undefined}
                    className="inline-flex items-center gap-2 rounded-full border border-brand-blue px-4 py-2 text-sm font-semibold text-brand-blue transition-colors hover:bg-brand-blue hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2"
                  >
                    <DownloadIcon className="h-4 w-4" />
                    Descargar PDF
                  </a>
                  {workshop.pdfName && (
                    <p className="max-w-48 break-words text-xs leading-snug text-muted">
                      {workshop.pdfName}
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        </article>
      </div>

      {area && related.length > 0 && (
        <section aria-labelledby="related-workshops-heading" className="bg-tint">
          <div className="mx-auto w-full max-w-[1240px] px-5 py-14 lg:px-8 lg:py-20">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <h2
                id="related-workshops-heading"
                className="font-serif text-4xl leading-tight text-foreground sm:text-5xl"
              >
                Más talleres de {area.name}
              </h2>

              <Link
                href={`/ejes/${area.id}`}
                className="inline-flex items-center gap-2 text-sm font-semibold text-foreground transition-colors hover:text-brand-blue focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2"
              >
                Ver el eje completo
                <ArrowRightIcon className="h-4 w-4" />
              </Link>
            </div>

            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((item) => (
                <RelatedWorkshopCard key={item.id} workshop={item} />
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}

function RelatedWorkshopCard({ workshop }: { workshop: PublicWorkshop }) {
  return (
    <article>
      <Link
        href={`/talleres/${workshop.id}`}
        aria-label={`Ver programa: ${workshop.title}`}
        className="group flex h-full flex-col overflow-hidden rounded-2xl border border-line/60 bg-background shadow-sm transition-shadow hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2"
      >
        <div className="relative aspect-[4/3] overflow-hidden bg-tint">
          <Image
            src={workshop.imageUrl}
            alt={workshop.title}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        </div>

        <div className="flex flex-1 flex-col p-5 sm:p-6">
          <h3 className="font-serif text-2xl leading-snug text-foreground transition-colors group-hover:text-brand-blue">
            {workshop.title}
          </h3>
          <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted">
            {workshop.description}
          </p>
          <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-blue">
            Ver programa
            <ArrowUpRightIcon className="h-4 w-4" />
          </span>
        </div>
      </Link>
    </article>
  );
}

function StatusMessage({ title }: { title: string }) {
  return (
    <div className="mx-auto w-full max-w-[1240px] px-5 py-14 lg:px-8 lg:py-20">
      <h1 className="font-serif text-3xl leading-tight text-foreground sm:text-4xl">
        {title}
      </h1>
      <Link
        href="/#ejes-de-accion"
        className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-brand-blue transition-colors hover:text-brand-blue-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-4"
      >
        <ArrowLeftIcon className="h-4 w-4" />
        Volver a ejes de acción
      </Link>
    </div>
  );
}

function ArrowLeftIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M19 12H5M11 18l-6-6 6-6" />
    </svg>
  );
}

function ArrowRightIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

function ArrowUpRightIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M7 17 17 7M9 7h8v8" />
    </svg>
  );
}

function DownloadIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <path d="m7 10 5 5 5-5" />
      <path d="M12 15V3" />
    </svg>
  );
}
