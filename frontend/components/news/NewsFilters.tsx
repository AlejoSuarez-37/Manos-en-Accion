"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { NEWS_CATEGORIES, type NewsCategory } from "@/lib/news";

interface NewsFiltersProps {
    initialSearch: string;
    initialCategory: NewsCategory | "";
}

const DEBOUNCE_MS = 300;

function buildNewsUrl(
    pathname: string,
    search: string,
    category: NewsCategory | "",
): string {
    const params = new URLSearchParams();
    const trimmed = search.trim();
    if (trimmed) params.set("search", trimmed);
    if (category) params.set("category", category);

    const query = params.toString();
    return query ? `${pathname}?${query}` : pathname;
}

export default function NewsFilters({
    initialSearch,
    initialCategory,
}: NewsFiltersProps) {
    const router = useRouter();
    const pathname = usePathname();
    const [isPending, startTransition] = useTransition();

    const [search, setSearch] = useState(initialSearch);
    const [category, setCategory] = useState<NewsCategory | "">(initialCategory);

    const isFirstRender = useRef(true);

    useEffect(() => {
        if (isFirstRender.current) {
            isFirstRender.current = false;
            return;
        }

        const timer = window.setTimeout(() => {
            startTransition(() => {
                router.replace(buildNewsUrl(pathname, search, category), {
                    scroll: false,
                });
            });
        }, DEBOUNCE_MS);

        return () => window.clearTimeout(timer);
    }, [search, category, pathname, router, startTransition]);

    return (
        <div className="mt-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative w-full lg:max-w-xl">
                <SearchIcon className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                <input
                    type="search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Buscar noticias por título o palabra clave"
                    aria-label="Buscar noticias"
                    aria-busy={isPending}
                    className="w-full rounded-xl border border-line bg-background py-3 pl-11 pr-4 text-sm text-foreground outline-none transition-colors placeholder:text-muted focus:border-brand-blue"
                />
            </div>

            <div className="flex items-center gap-3">
                <label htmlFor="news-category" className="text-sm text-muted">
                    Filtrar por
                </label>
                <select
                    id="news-category"
                    value={category}
                    onChange={(event) =>
                        setCategory(event.target.value as NewsCategory | "")
                    }
                    className="rounded-xl border border-line bg-background px-4 py-3 text-sm text-foreground outline-none transition-colors focus:border-brand-blue"
                >
                    <option value="">Todos los temas</option>
                    {NEWS_CATEGORIES.map((item) => (
                        <option key={item} value={item}>
                            {item}
                        </option>
                    ))}
                </select>
            </div>

            <span role="status" className="sr-only">
                {isPending ? "Actualizando resultados…" : ""}
            </span>
        </div>
    );
}

function SearchIcon({ className }: { className?: string }) {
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
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
        </svg>
    );
}