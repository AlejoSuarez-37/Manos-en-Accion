"use client";

import { useEffect, useState } from "react";
import { getLatestNews, type PublicNewsListItem } from "@/lib/news";
import Link from "next/link";
import NewsCard from "./NewsCard";

const gradients = [
  "from-[#d7ebe3] via-[#eef6f8] to-[#f6f0e4]",
  "from-[#e7e2d5] via-[#eef6f8] to-[#dbe9f1]",
  "from-[#e9dfd2] via-[#f7f1e6] to-[#d9ebe4]",
];

export default function NewsSection() {
  const [news, setNews] = useState<PublicNewsListItem[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );

  useEffect(() => {
    let cancelled = false;

    getLatestNews(3)
      .then((data) => {
        if (cancelled) return;
        setNews(data);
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
      id="noticias"
      aria-labelledby="news-heading"
      className="scroll-mt-24 lg:scroll-mt-32"
    >
      <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-muted">
            <NewspaperIcon className="h-4 w-4 text-brand-blue" />
            Noticias
          </span>
          <h2
            id="news-heading"
            className="mt-4 max-w-2xl font-serif text-4xl leading-[1.05] text-foreground sm:text-5xl"
          >
            Pequeñas historias. Grandes encuentros.
          </h2>
        </div>

        <Link
          href="/noticias"
          className="inline-flex items-center gap-2 text-sm font-semibold text-foreground transition-colors hover:text-brand-blue"
        >
          Ver todas las noticias
          <ArrowRightIcon className="h-4 w-4" />
        </Link>
      </div>

      {status === "loading" && <SkeletonGrid />}

      {status === "error" && (
        <p className="mt-10 text-sm text-muted">
          No pudimos cargar las noticias.
        </p>
      )}

      {status === "ready" && news.length === 0 && (
        <p className="mt-10 text-sm text-muted">
          Todavía no hay noticias publicadas.
        </p>
      )}

      {status === "ready" && news.length > 0 && (
        <div className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {news.map((item, index) => (
            <Link
              key={item.id}
              href={`/noticias/${item.id}`}
              aria-label={`Ver noticia: ${item.title}`}
              className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-4"
            >
              <NewsCard news={item} index={index} />
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}

function SkeletonGrid() {
  return (
    <div className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
      {gradients.map((gradient, index) => (
        <div key={index} className="animate-pulse">
          <div
            className={`aspect-[4/3] rounded-2xl bg-gradient-to-br ${gradient}`}
          />
          <div className="mt-4 h-3 w-24 rounded bg-foreground/10" />
          <div className="mt-3 h-6 w-4/5 rounded bg-foreground/10" />
          <div className="mt-2 h-4 w-full rounded bg-foreground/10" />
        </div>
      ))}
    </div>
  );
}

function NewspaperIcon({ className }: { className?: string }) {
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
      <path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-2 2Zm0 0a2 2 0 0 1-2-2v-9c0-1.1.9-2 2-2h2" />
      <path d="M18 14h-8M15 18h-5" />
      <path d="M10 6h8v4h-8V6Z" />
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
