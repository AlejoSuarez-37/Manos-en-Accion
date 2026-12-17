"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { logout, type AuthRole } from "@/lib/auth";

const itemClassName =
  "flex items-center gap-2 whitespace-nowrap rounded-xl px-3 py-3 text-sm font-semibold transition-colors";

export default function AdminSidebar({ role }: { role: AuthRole }) {
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isMenuOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsMenuOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isMenuOpen]);

  function closeMenu() {
    setIsMenuOpen(false);
  }

  async function handleLogout() {
    if (isLoggingOut) return;

    setIsLoggingOut(true);
    setError("");

    try {
      await logout();
      window.location.replace("/login");
    } catch {
      setError("No pudimos cerrar sesión. Intentá de nuevo.");
      setIsLoggingOut(false);
    }
  }

  return (
    <>
      <header className="sticky top-0 z-40 flex items-center justify-between border-b border-white/15 bg-brand-blue px-4 py-3 text-white lg:hidden">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/60">
            Panel
          </p>
          <p className="font-serif text-lg">Administración</p>
        </div>
        <button
          type="button"
          onClick={() => setIsMenuOpen(true)}
          aria-label="Abrir menú de administración"
          aria-expanded={isMenuOpen}
          aria-controls="admin-navigation"
          className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-white/20 transition-colors hover:bg-white/10"
        >
          <MenuIcon className="h-5 w-5" />
        </button>
      </header>

      {isMenuOpen ? (
        <button
          type="button"
          aria-label="Cerrar menú de administración"
          onClick={closeMenu}
          className="fixed inset-0 z-40 cursor-default bg-black/50 lg:hidden"
        />
      ) : null}

      <aside
        id="admin-navigation"
        aria-label="Navegación de administración"
        className={`fixed inset-y-0 left-0 z-50 h-screen w-72 max-w-[85vw] flex-col overflow-y-auto bg-brand-blue text-white lg:sticky lg:top-0 lg:z-auto lg:flex lg:w-64 ${
          isMenuOpen ? "flex" : "hidden"
        }`}
      >
        <div className="flex items-start justify-between border-b border-white/15 px-6 py-6">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/60">
              Panel
            </p>
            <p className="mt-1 font-serif text-2xl">Administración</p>
          </div>
          <button
            type="button"
            onClick={closeMenu}
            aria-label="Cerrar menú"
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-white/20 transition-colors hover:bg-white/10 lg:hidden"
          >
            <CloseIcon className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex flex-1 flex-col gap-2 p-4">
          <Link
            href="/"
            onClick={closeMenu}
            className={`${itemClassName} hover:bg-white/10`}
          >
            <ArrowLeftIcon className="h-4 w-4" />
            Volver a la página
          </Link>

          <Link
            href="/admin/banners"
            onClick={closeMenu}
            className={`${itemClassName} hover:bg-white/10`}
          >
            <ImageIcon className="h-4 w-4" />
            Banners
          </Link>

          <Link
            href="/admin/logo"
            onClick={closeMenu}
            className={`${itemClassName} hover:bg-white/10`}
          >
            <LogoIcon className="h-4 w-4" />
            Logo del sitio
          </Link>

          <Link
            href="/admin/redes"
            onClick={closeMenu}
            className={`${itemClassName} hover:bg-white/10`}
          >
            <SocialLinksIcon className="h-4 w-4" />
            Redes sociales
          </Link>

          <Link
            href="/admin/noticias"
            onClick={closeMenu}
            className={`${itemClassName} hover:bg-white/10`}
          >
            <NewsIcon className="h-4 w-4" />
            Noticias
          </Link>

          <Link
            href="/admin/ejes"
            onClick={closeMenu}
            className={`${itemClassName} hover:bg-white/10`}
          >
            <FocusAreaIcon className="h-4 w-4" />
            Ejes de Acción
          </Link>

          <Link
            href="/admin/quienes-somos"
            onClick={closeMenu}
            className={`${itemClassName} hover:bg-white/10`}
          >
            <InfoIcon className="h-4 w-4" />
            Quiénes somos
          </Link>

          <Link
            href="/admin/equipo"
            onClick={closeMenu}
            className={`${itemClassName} hover:bg-white/10`}
          >
            <TeamIcon className="h-4 w-4" />
            Miembros del Equipo
          </Link>

          <Link
            href="/admin/marcas"
            onClick={closeMenu}
            className={`${itemClassName} hover:bg-white/10`}
          >
            <SponsorIcon className="h-4 w-4" />
            Marcas y Patrocinadores
          </Link>

          {role === "admin" ? (
            <Link
              href="/admin/configuracion"
              onClick={closeMenu}
              className={`${itemClassName} hover:bg-white/10`}
            >
              <GearIcon className="h-4 w-4" />
              Configuración
            </Link>
          ) : null}

          <div className="mt-auto flex flex-col gap-2">
            <Link
              href="/admin/cuenta"
              onClick={closeMenu}
              className={`${itemClassName} hover:bg-white/10`}
            >
              <AccountIcon className="h-4 w-4" />
              Cuenta
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              disabled={isLoggingOut}
              className={`${itemClassName} cursor-pointer hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-60`}
            >
              <LogoutIcon className="h-4 w-4" />
              {isLoggingOut ? "Cerrando sesión..." : "Cerrar sesión"}
            </button>
          </div>

          {error ? (
            <p
              role="alert"
              className="rounded-xl bg-red-500/15 px-4 py-3 text-xs text-red-100"
            >
              {error}
            </p>
          ) : null}
        </nav>
      </aside>
    </>
  );
}

function MenuIcon({ className }: { className?: string }) {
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
      <path d="M4 6h16M4 12h16M4 18h16" />
    </svg>
  );
}

function CloseIcon({ className }: { className?: string }) {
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
      <path d="m18 6-12 12M6 6l12 12" />
    </svg>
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
      <path d="M19 12H5" />
      <path d="m12 19-7-7 7-7" />
    </svg>
  );
}

function ImageIcon({ className }: { className?: string }) {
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
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <circle cx="9" cy="10" r="2" />
      <path d="m21 15-5-5L5 20" />
    </svg>
  );
}

function LogoIcon({ className }: { className?: string }) {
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
      <circle cx="12" cy="12" r="9" />
      <path d="M8 15c1.2-4 2.5-6 4-6s2.8 2 4 6" />
      <path d="M8.5 12h7" />
    </svg>
  );
}

function SocialLinksIcon({ className }: { className?: string }) {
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
      <circle cx="18" cy="5" r="3" />
      <circle cx="6" cy="12" r="3" />
      <circle cx="18" cy="19" r="3" />
      <path d="m8.6 10.5 6.8-4M8.6 13.5l6.8 4" />
    </svg>
  );
}

function NewsIcon({ className }: { className?: string }) {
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
      <path d="M4 5h13a2 2 0 0 1 2 2v12H6a2 2 0 0 1-2-2V5Z" />
      <path d="M19 9h1a2 2 0 0 1 2 2v8H7" />
      <path d="M8 9h5M8 13h5M8 17h3" />
    </svg>
  );
}

function FocusAreaIcon({ className }: { className?: string }) {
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
      <circle cx="12" cy="12" r="8" />
      <circle cx="12" cy="12" r="3" />
      <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
    </svg>
  );
}

function InfoIcon({ className }: { className?: string }) {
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
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5" />
      <path d="M12 7.5h.01" />
    </svg>
  );
}

function TeamIcon({ className }: { className?: string }) {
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
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  );
}

function SponsorIcon({ className }: { className?: string }) {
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
      <path d="M3 21h18" />
      <path d="M5 21V7l7-4 7 4v14" />
      <path d="M9 21v-5h6v5" />
      <path d="M9 10h.01M15 10h.01" />
    </svg>
  );
}

function GearIcon({ className }: { className?: string }) {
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
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </svg>
  );
}

function AccountIcon({ className }: { className?: string }) {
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
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21a8 8 0 0 1 16 0" />
    </svg>
  );
}

function LogoutIcon({ className }: { className?: string }) {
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
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <path d="m16 17 5-5-5-5" />
      <path d="M21 12H9" />
    </svg>
  );
}
