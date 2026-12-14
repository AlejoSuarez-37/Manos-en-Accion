"use client";

import Link from "next/link";
import { useState } from "react";
import { logout, type AuthRole } from "@/lib/auth";

const itemClassName =
  "flex items-center gap-2 whitespace-nowrap rounded-xl px-3 py-3 text-sm font-semibold transition-colors";

export default function AdminSidebar({ role }: { role: AuthRole }) {
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [error, setError] = useState("");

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
    <aside
      aria-label="Navegación de administración"
      className="sticky top-0 flex h-screen w-64 shrink-0 flex-col overflow-y-auto bg-brand-blue text-white"
    >
      <div className="border-b border-white/15 px-6 py-6">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/60">
          Panel
        </p>
        <p className="mt-1 font-serif text-2xl">Administración</p>
      </div>

      <nav className="flex flex-1 flex-col gap-2 p-4">
        <Link
          href="/"
          className={`${itemClassName} hover:bg-white/10`}
        >
          <ArrowLeftIcon className="h-4 w-4" />
          Volver a la página
        </Link>

        <Link href="/admin/banners" className={`${itemClassName} hover:bg-white/10`}>
          <ImageIcon className="h-4 w-4" />
          Banners
        </Link>

        <Link href="/admin/noticias" className={`${itemClassName} hover:bg-white/10`}>
          <NewsIcon className="h-4 w-4" />
          Noticias
        </Link>

        <Link href="/admin/ejes" className={`${itemClassName} hover:bg-white/10`}>
          <FocusAreaIcon className="h-4 w-4" />
          Ejes de Acción
        </Link>

        <Link href="/admin/equipo" className={`${itemClassName} hover:bg-white/10`}>
          <TeamIcon className="h-4 w-4" />
          Miembros del Equipo
        </Link>

        <Link href="/admin/marcas" className={`${itemClassName} hover:bg-white/10`}>
          <SponsorIcon className="h-4 w-4" />
          Marcas y Patrocinadores
        </Link>

        {role === "admin" ? (
          <button
            type="button"
            aria-disabled="true"
            className={`${itemClassName} cursor-not-allowed text-white/60`}
          >
            <GearIcon className="h-4 w-4" />
            Configuración
          </button>
        ) : null}

        <div className="mt-auto flex flex-col gap-2">
          <Link href="/admin/cuenta" className={`${itemClassName} hover:bg-white/10`}>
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
