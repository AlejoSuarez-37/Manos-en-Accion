import type { Metadata } from "next";
import { redirect } from "next/navigation";
import NewsBreadcrumb from "@/components/news/NewsBreadcrumb";
import NewsFilters from "@/components/news/NewsFilters";
import NewsListItem from "@/components/news/NewsListItem";
import NewsPagination from "@/components/news/NewsPagination";
import {
    getNews,
    NEWS_CATEGORIES,
    newsPageHref,
    type NewsCategory,
} from "@/lib/news";

export const metadata: Metadata = {
    title: "Noticias | Manos en Acción",
    description:
        "Historias, encuentros y aprendizajes de una comunidad que se pone en acción.",
};

interface NoticiasPageProps {
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function firstParam(value: string | string[] | undefined): string {
    return Array.isArray(value) ? value[0] ?? "" : value ?? "";
}

function isNewsCategory(value: string): value is NewsCategory {
    return (NEWS_CATEGORIES as string[]).includes(value);
}

function toPage(value: string): number {
    const parsed = Number.parseInt(value, 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
}

function countLabel(count: number): string {
    return count === 1 ? "1 noticia" : `${count} noticias`;
}

export default async function NoticiasPage({ searchParams }: NoticiasPageProps) {
    const params = await searchParams;

    const search = firstParam(params.search).trim();
    const rawCategory = firstParam(params.category);
    const category = isNewsCategory(rawCategory) ? rawCategory : undefined;
    const requestedPage = toPage(firstParam(params.page));

    const news = await getNews({
        search: search || undefined,
        category,
        page: requestedPage,
    });

    if (requestedPage > news.totalPages && news.totalPages > 0) {
        redirect(
            newsPageHref({
                page: news.totalPages,
                search: search || undefined,
                category,
            }),
        );
    }

    return (
        <main className="mx-auto flex w-full max-w-[1240px] flex-1 flex-col px-5 py-14 lg:px-8 lg:py-20">
            <NewsBreadcrumb />

            <h1 className="mt-6 font-serif text-5xl leading-tight text-foreground sm:text-6xl">
                Noticias
            </h1>
            <p className="mt-4 max-w-2xl text-base text-muted">
                Historias, encuentros y aprendizajes de una comunidad que se pone en
                acción.
            </p>

            <NewsFilters initialSearch={search} initialCategory={category ?? ""} />

            <div className="mt-10 flex items-center justify-between text-sm text-muted">
                <span>{countLabel(news.total)}</span>
                <span>Más recientes primero</span>
            </div>

            {news.items.length === 0 ? (
                <p className="mt-12 text-sm text-muted">
                    No encontramos noticias para esa búsqueda.
                </p>
            ) : (
                <>
                    <ul className="mt-2 divide-y divide-line">
                        {news.items.map((item, index) => (
                            <li key={item.id}>
                                <NewsListItem
                                    news={item}
                                    index={index + (news.page - 1) * news.limit}
                                />
                            </li>
                        ))}
                    </ul>

                    <NewsPagination
                        page={news.page}
                        totalPages={news.totalPages}
                        search={search || undefined}
                        category={category}
                    />
                </>
            )}
        </main>
    );
}
