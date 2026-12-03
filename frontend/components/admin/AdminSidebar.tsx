"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { logout } from "@/lib/auth";

const itemClassName =
  "flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition-colors";

export default function AdminSidebar() {
  const router = useRouter();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [error, setError] = useState("");

  async function handleLogout() {
    if (isLoggingOut) return;

    setIsLoggingOut(true);
    setError("");

    try {
      await logout();
      router.replace("/login");
    } catch {
      setError("No pudimos cerrar sesión. Intentá de nuevo.");
      setIsLoggingOut(false);
    }
  }

  return (
    <aside
      aria-label="Navegación de administración"
      className="flex min-h-screen w-64 shrink-0 flex-col bg-brand-blue text-white"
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

        <button
          type="button"
          aria-disabled="true"
          className={`${itemClassName} cursor-not-allowed text-white/60`}
        >
          <ImageIcon className="h-4 w-4" />
          Banners
        </button>

        <button
          type="button"
          onClick={handleLogout}
          disabled={isLoggingOut}
          className={`${itemClassName} mt-auto text-white/80 hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-60`}
        >
          <LogoutIcon className="h-4 w-4" />
          {isLoggingOut ? "Cerrando sesión..." : "Cerrar sesión"}
        </button>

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
