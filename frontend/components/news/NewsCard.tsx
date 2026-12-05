import Image from "next/image";
import type { PublicNewsListItem } from "@/lib/news";

const gradients = [
  "from-[#d7ebe3] via-[#eef6f8] to-[#f6f0e4]",
  "from-[#e7e2d5] via-[#eef6f8] to-[#dbe9f1]",
  "from-[#e9dfd2] via-[#f7f1e6] to-[#d9ebe4]",
];

const dateFormatter = new Intl.DateTimeFormat("es-AR", {
  day: "numeric",
  month: "long",
  year: "numeric",
});

interface NewsCardProps {
  news: PublicNewsListItem;
  index?: number;
  unoptimized?: boolean;
}

export default function NewsCard({
  news,
  index = 0,
  unoptimized,
}: NewsCardProps) {
  const subtitle = news.subtitle?.trim();

  return (
    <article className="group">
      <div className="relative aspect-[4/3] overflow-hidden rounded-2xl">
        <div
          className={`absolute inset-0 bg-gradient-to-br ${gradients[index % gradients.length]}`}
        />
        <div className="absolute inset-0 flex items-center justify-center">
          <SparkIcon className="h-16 w-16 text-brand-blue/15" />
        </div>
        {news.imageUrl ? (
          <Image
            src={news.imageUrl}
            alt={news.title}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover"
            unoptimized={unoptimized}
          />
        ) : null}
        <span className="absolute left-4 top-4 rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-foreground shadow-sm">
          {news.category}
        </span>
      </div>

      <p className="mt-4 text-xs text-muted">
        {formatDate(news.publishedAt)}
      </p>
      <h3 className="mt-2 font-serif text-2xl leading-snug text-foreground transition-colors group-hover:text-brand-blue">
        {news.title}
      </h3>
      <p
        className={`mt-2 text-sm leading-relaxed text-muted ${
          subtitle ? "" : "line-clamp-2"
        }`}
      >
        {subtitle || news.excerpt}
      </p>
    </article>
  );
}

function formatDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : dateFormatter.format(date);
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
