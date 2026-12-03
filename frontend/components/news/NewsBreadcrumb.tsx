import Link from "next/link";

export default function NewsBreadcrumb() {
    return (
        <nav
            aria-label="Migas de pan"
            className="text-xs font-semibold uppercase tracking-[0.18em] text-muted"
        >
            <Link href="/" className="transition-colors hover:text-brand-blue">
                Inicio
            </Link>
            <span className="mx-2 text-line">/</span>
            <span className="text-foreground">Noticias</span>
        </nav>
    );
}