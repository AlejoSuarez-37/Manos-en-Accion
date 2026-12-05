"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ApiError } from "@/lib/api";
import {
  formatNewsDate,
  getNewsById,
  getRelatedNews,
  type PublicNews,
  type PublicNewsListItem,
} from "@/lib/news";
import NewsDetailSkeleton from "./NewsDetailSkeleton";
import RelatedNewsSection from "./RelatedNewsSection";

type Status = "loading" | "ready" | "not-found" | "error";

export default function NewsDetail({ newsId }: { newsId: string }) {
  const [news, setNews] = useState<PublicNews | null>(null);
  const [related, setRelated] = useState<PublicNewsListItem[]>([]);
  const [status, setStatus] = useState<Status>("loading");

  useEffect(() => {
    let cancelled = false;

    getNewsById(newsId)
      .then((data) => {
        if (cancelled) return;

        setNews(data);
        setStatus("ready");

        getRelatedNews(newsId, data.category, 2)
          .then((items) => {
            if (!cancelled) setRelated(items);
          })
          .catch(() => {
            if (!cancelled) setRelated([]);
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
  }, [newsId]);

  if (status === "loading") {
    return <NewsDetailSkeleton />;
  }

  if (status === "not-found") {
    return <StatusMessage title="No encontramos esta noticia." />;
  }

  if (status === "error") {
    return <StatusMessage title="No pudimos cargar esta noticia." />;
  }

  if (!news) return null;

  return (
    <>
      <div className="mx-auto w-full max-w-[1240px] px-5 py-14 lg:px-8 lg:py-20">
        <article aria-labelledby="news-title">
          <Link
            href="/noticias"
            className="inline-flex items-center gap-2 text-sm font-semibold text-foreground transition-colors hover:text-brand-blue focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-4"
          >
            <ArrowLeftIcon className="h-4 w-4" />
            Volver a noticias
          </Link>

          <div className="mt-6 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center rounded-full bg-tint px-3 py-1 text-xs font-semibold text-brand-blue">
              {news.category}
            </span>
            <span className="inline-flex items-center rounded-full bg-tint px-3 py-1 text-xs font-semibold text-brand-blue">
              {formatNewsDate(news.publishedAt)}
            </span>
          </div>

          <h1
            id="news-title"
            className="mt-5 max-w-4xl font-serif text-4xl leading-[1.05] text-foreground sm:text-5xl lg:text-6xl"
          >
            {news.title}
          </h1>

          {news.subtitle && (
            <p className="mt-5 max-w-3xl text-base leading-relaxed text-muted">
              {news.subtitle}
            </p>
          )}
        </article>

        <div className="relative mt-10 aspect-[16/9] overflow-hidden rounded-3xl border border-line bg-tint">
          <Image
            src={news.imageUrl}
            alt={news.title}
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 1240px"
            className="object-cover"
          />
        </div>

        <div className="mx-auto mt-10 max-w-3xl lg:mt-12">
          <div
            className="news-body"
            dangerouslySetInnerHTML={{ __html: news.bodyHtml }}
          />
        </div>
      </div>

      {related.length > 0 && <RelatedNewsSection items={related} />}
    </>
  );
}

function StatusMessage({ title }: { title: string }) {
  return (
    <div className="mx-auto w-full max-w-[1240px] px-5 py-14 lg:px-8 lg:py-20">
      <h1 className="font-serif text-3xl leading-tight text-foreground sm:text-4xl">
        {title}
      </h1>
      <Link
        href="/noticias"
        className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-brand-blue transition-colors hover:text-brand-blue-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-4"
      >
        <ArrowLeftIcon className="h-4 w-4" />
        Volver a noticias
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
