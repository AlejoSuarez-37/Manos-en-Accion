import Image from "next/image";
import type { PublicNewsListItem } from "@/lib/news";

interface NewsListItemProps {
    news: PublicNewsListItem;
    index: number;
}

export default function NewsListItem({ news, index }: NewsListItemProps) {
    const reversed = index % 2 === 1;

    return (
        <article className="grid gap-6 py-10 lg:grid-cols-2 lg:items-center lg:gap-12">
            <div
                className={`relative aspect-[4/3] overflow-hidden rounded-3xl bg-tint ${reversed ? "lg:order-last" : ""
                    }`}
            >
                <Image
                    src={news.imageUrl}
                    alt={news.title}
                    fill
                    sizes="(max-width: 1023px) 100vw, 50vw"
                    className="object-cover"
                />
            </div>

            <div>
                <span className="inline-flex items-center rounded-full bg-tint px-3 py-1 text-xs font-semibold text-brand-blue">
                    {news.category}
                </span>

                <h2 className="mt-4 font-serif text-3xl leading-snug text-foreground sm:text-4xl">
                    {news.title}
                </h2>

                {news.subtitle && (
                    <p className="mt-3 text-base font-semibold text-foreground">
                        {news.subtitle}
                    </p>
                )}

                <p className="mt-3 text-sm leading-relaxed text-muted">
                    {news.excerpt}
                </p>

                <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-blue">
                    Ver más
                    <ArrowUpRightIcon className="h-4 w-4" />
                </span>
            </div>
        </article>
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