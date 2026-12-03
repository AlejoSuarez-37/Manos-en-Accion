import type { ReactNode } from "react";
import Link from "next/link";
import { newsPageHref, type NewsCategory } from "@/lib/news";

interface NewsPaginationProps {
    page: number;
    totalPages: number;
    search?: string;
    category?: NewsCategory;
}

const arrowClass =
    "flex h-9 w-9 items-center justify-center rounded-full border transition-colors";

export default function NewsPagination({
    page,
    totalPages,
    search,
    category,
}: NewsPaginationProps) {
    if (totalPages <= 1) return null;

    return (
        <nav
            aria-label="Paginación de noticias"
            className="mt-10 flex flex-wrap items-center justify-between gap-5 border-t border-line pt-8"
        >
            <span className="text-sm font-medium tabular-nums text-foreground">
                {String(page).padStart(2, "0")}
                <span className="ml-1 text-muted">
                    / {String(totalPages).padStart(2, "0")}
                </span>
            </span>

            <div className="flex items-center gap-4">
                <div className="flex items-center gap-1.5">
                    {Array.from({ length: totalPages }, (_, index) => {
                        const target = index + 1;
                        const active = target === page;

                        return (
                            <Link
                                key={target}
                                href={newsPageHref({ page: target, search, category })}
                                aria-label={`Ir a la página ${target}`}
                                aria-current={active ? "page" : undefined}
                                className={`inline-block h-1.5 rounded-full transition-all ${active
                                    ? "w-6 bg-brand-blue"
                                    : "w-1.5 bg-foreground/20 hover:bg-foreground/40"
                                    }`}
                            />
                        );
                    })}
                </div>

                <div className="flex items-center gap-2">
                    <PageArrow
                        href={newsPageHref({ page: page - 1, search, category })}
                        enabled={page > 1}
                        label="Página anterior"
                    >
                        <ArrowLeftIcon className="h-4 w-4" />
                    </PageArrow>
                    <PageArrow
                        href={newsPageHref({ page: page + 1, search, category })}
                        enabled={page < totalPages}
                        label="Página siguiente"
                    >
                        <ArrowRightIcon className="h-4 w-4" />
                    </PageArrow>
                </div>
            </div>
        </nav>
    );
}

interface PageArrowProps {
    href: string;
    enabled: boolean;
    label: string;
    children: ReactNode;
}

function PageArrow({ href, enabled, label, children }: PageArrowProps) {
    if (!enabled) {
        return (
            <span
                aria-disabled="true"
                aria-label={label}
                className={`${arrowClass} cursor-not-allowed border-foreground/20 text-foreground opacity-40`}
            >
                {children}
            </span>
        );
    }

    return (
        <Link
            href={href}
            aria-label={label}
            className={`${arrowClass} border-foreground/20 text-foreground hover:border-brand-blue hover:text-brand-blue`}
        >
            {children}
        </Link>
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
            <path d="M19 12H5M11 6l-6 6 6 6" />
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