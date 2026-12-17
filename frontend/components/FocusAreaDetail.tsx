"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ApiError } from "@/lib/api";
import {
  getFocusArea,
  type PublicFocusArea,
  type PublicWorkshop,
} from "@/lib/focus-areas";
import FocusAreaDetailSkeleton from "./FocusAreaDetailSkeleton";

type Status = "loading" | "ready" | "not-found" | "error";

export default function FocusAreaDetail({
  focusAreaId,
}: {
  focusAreaId: string;
}) {
  const [area, setArea] = useState<PublicFocusArea | null>(null);
  const [status, setStatus] = useState<Status>("loading");

  useEffect(() => {
    let cancelled = false;

    getFocusArea(focusAreaId)
      .then((data) => {
        if (cancelled) return;
        setArea(data);
        setStatus("ready");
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
  }, [focusAreaId]);

  useEffect(() => {
    if (status !== "ready") return;

    const targetId = window.location.hash.slice(1);
    if (!targetId) return;

    document.getElementById(targetId)?.scrollIntoView();
  }, [status]);

  if (status === "loading") {
    return <FocusAreaDetailSkeleton />;
  }

  if (status === "not-found") {
    return <StatusMessage title="No encontramos este eje de acción." />;
  }

  if (status === "error") {
    return <StatusMessage title="No pudimos cargar este eje de acción." />;
  }

  if (!area) return null;

  return (
    <article>
      <header>
        <h1 className="max-w-4xl font-serif text-4xl leading-[1.05] text-foreground sm:text-5xl">
          {area.name}
        </h1>
        {area.description && (
          <p className="mt-5 max-w-3xl text-base leading-relaxed text-muted">
            {area.description}
          </p>
        )}
      </header>

      <div className="mt-10 border-t border-dotted border-line" />

      {area.workshops.length > 0 ? (
        <div className="mt-10 flex flex-col gap-10">
          {area.workshops.map((workshop) => (
            <WorkshopRow key={workshop.id} workshop={workshop} />
          ))}
        </div>
      ) : (
        <p className="mt-10 text-sm text-muted">
          Todavía no hay talleres asociados a este eje.
        </p>
      )}
    </article>
  );
}

function WorkshopRow({ workshop }: { workshop: PublicWorkshop }) {
  return (
    <article
      id={`taller-${workshop.id}`}
      className="grid scroll-mt-24 gap-5 sm:grid-cols-[auto_1fr] lg:scroll-mt-32 lg:grid-cols-[auto_1fr_auto] lg:items-start"
    >
      <div className="relative aspect-square w-28 shrink-0 overflow-hidden rounded-2xl border border-line bg-tint sm:w-32 lg:w-36">
        <Image
          src={workshop.imageUrl}
          alt=""
          fill
          sizes="(max-width: 640px) 112px, (max-width: 1024px) 128px, 144px"
          className="object-cover"
        />
      </div>

      <div>
        <h2 className="font-serif text-2xl leading-snug text-foreground">
          <Link
            href={`/talleres/${workshop.id}`}
            className="transition-colors hover:text-brand-blue focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2"
          >
            {workshop.title}
          </Link>
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted">
          {workshop.description}
        </p>
        <Link
          href={`/talleres/${workshop.id}`}
          className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-blue transition-colors hover:text-brand-blue-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2"
        >
          Ver programa
          <ArrowUpRightIcon className="h-4 w-4" />
        </Link>
      </div>

      {workshop.pdfUrl && (
        <div className="flex flex-col items-start gap-1.5 self-start justify-self-start sm:col-span-2 lg:col-span-1 lg:items-end lg:justify-self-end">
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
            <p className="max-w-48 break-words text-xs leading-snug text-muted lg:text-right">
              {workshop.pdfName}
            </p>
          )}
        </div>
      )}
    </article>
  );
}

function StatusMessage({ title }: { title: string }) {
  return (
    <div>
      <h1 className="font-serif text-3xl leading-tight text-foreground sm:text-4xl">
        {title}
      </h1>
      <Link
        href="/#ejes-de-accion"
        className="mt-5 inline-flex text-sm font-semibold text-brand-blue transition-colors hover:text-brand-blue-dark"
      >
        Volver a ejes de acción
      </Link>
    </div>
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
