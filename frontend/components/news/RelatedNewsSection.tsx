import Image from "next/image";
import Link from "next/link";
import type { PublicNewsListItem } from "@/lib/news";

interface RelatedNewsSectionProps {
  items: PublicNewsListItem[];
}

export default function RelatedNewsSection({
  items,
}: RelatedNewsSectionProps) {
  return (
    <section aria-labelledby="related-news-heading" className="bg-tint">
      <div className="mx-auto w-full max-w-[1240px] px-5 py-14 lg:px-8 lg:py-20">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <h2
            id="related-news-heading"
            className="font-serif text-4xl leading-tight text-foreground sm:text-5xl"
          >
            Más noticias
          </h2>

          <Link
            href="/noticias"
            className="inline-flex items-center gap-2 text-sm font-semibold text-foreground transition-colors hover:text-brand-blue focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2"
          >
            Ver todas las noticias
            <ArrowRightIcon className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-8 grid gap-6 sm:grid-cols-2">
          {items.map((item) => (
            <RelatedNewsCard key={item.id} news={item} />
          ))}
        </div>
      </div>
    </section>
  );
}

function RelatedNewsCard({ news }: { news: PublicNewsListItem }) {
  const subtitle = news.subtitle?.trim();

  return (
    <article>
      <Link
        href={`/noticias/${news.id}`}
        aria-label={`Ver noticia: ${news.title}`}
        className="group flex h-full flex-col overflow-hidden rounded-2xl border border-line/60 bg-background shadow-sm transition-shadow hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2"
      >
        <div className="relative aspect-[16/9] overflow-hidden bg-tint">
          <Image
            src={news.imageUrl}
            alt={news.title}
            fill
            sizes="(max-width: 640px) 100vw, 50vw"
            className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        </div>

        <div className="flex flex-1 flex-col p-5 sm:p-6">
          <span className="inline-flex w-fit items-center rounded-full bg-tint px-3 py-1 text-xs font-semibold text-brand-blue">
            {news.category}
          </span>

          <h3 className="mt-3 font-serif text-2xl leading-snug text-foreground transition-colors group-hover:text-brand-blue">
            {news.title}
          </h3>

          <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted">
            {subtitle || news.excerpt}
          </p>

          <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-blue">
            Ver más
            <ArrowUpRightIcon className="h-4 w-4" />
          </span>
        </div>
      </Link>
    </article>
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
