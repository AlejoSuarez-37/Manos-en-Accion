import Image from "next/image";
import Link from "next/link";

const navLinks = [
  { label: "Ejes de acción", href: "/#ejes-de-accion" },
  { label: "¿Quiénes somos?", href: "/#quienes-somos" },
  { label: "Contacto", href: "/#contacto" },
  { label: "Noticias", href: "/noticias" },
  { label: "Administración", href: "/login" },
];

export default function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 h-24 w-full border-b border-line/60 bg-white/95 backdrop-blur lg:h-[108px]">
      <div className="mx-auto flex h-full w-full max-w-[1240px] items-center justify-between gap-6 px-5 lg:px-8">
        <Link
          href="/"
          className="flex shrink-0 items-center"
          aria-label="Manos en Acción — Inicio"
        >
          <Image
            src="/logo.jpg"
            alt="Manos en Acción"
            width={100}
            height={100}
            priority
            className="h-16 w-16 rounded-xl object-contain lg:h-[100px] lg:w-[100px]"
          />
        </Link>

        <nav
          className="hidden items-center gap-6 lg:flex"
          aria-label="Navegación principal"
        >
          {navLinks.map((link) => (
            <Link
              key={link.label}
              href={link.href}
              className="text-sm font-medium text-foreground/75 transition-colors hover:text-brand-blue"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <Link
          href="/donaciones"
          className="inline-flex shrink-0 items-center gap-2 rounded-full bg-brand-blue px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-blue-dark"
        >
          Quiero donar
          <HeartIcon className="h-4 w-4 text-white" />
        </Link>
      </div>
    </header>
  );
}

function HeartIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M12 21s-7.5-4.6-9.5-9.1C1.2 8.5 3 5 6.4 5c2 0 3.4 1.1 4.3 2.4l1.3 1.9 1.3-1.9C14.2 6.1 15.6 5 17.6 5 21 5 22.8 8.5 21.5 11.9 19.5 16.4 12 21 12 21Z" />
    </svg>
  );
}
