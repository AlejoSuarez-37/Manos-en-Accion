"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ApiError } from "@/lib/api";
import { getAdminSettings, type AdminSettings } from "@/lib/settings";
import { useAdminUser } from "./AdminShell";
import EditorsManager from "./EditorsManager";
import ContactSettingsForm from "./configuracion/ContactSettingsForm";
import DonationSettingsForm from "./configuracion/DonationSettingsForm";
import WhatsAppSettingsForm from "./configuracion/WhatsAppSettingsForm";

type Status = "loading" | "ready" | "error" | "forbidden";

export default function ConfiguracionManager() {
  const router = useRouter();
  const user = useAdminUser();
  const [status, setStatus] = useState<Status>("loading");
  const [settings, setSettings] = useState<AdminSettings | null>(null);
  const [attempt, setAttempt] = useState(0);

  const isForbidden = user !== null && user.role !== "admin";

  useEffect(() => {
    if (isForbidden) return;

    let cancelled = false;

    getAdminSettings()
      .then((data) => {
        if (cancelled) return;
        setSettings(data);
        setStatus("ready");
      })
      .catch((error) => {
        if (cancelled) return;
        if (error instanceof ApiError && error.status === 401) {
          router.replace("/login");
          return;
        }
        setStatus(error instanceof ApiError && error.status === 403 ? "forbidden" : "error");
      });

    return () => {
      cancelled = true;
    };
  }, [attempt, isForbidden, router, user]);

  if (isForbidden || status === "forbidden") {
    return (
      <div className="mx-auto w-full max-w-2xl px-5 py-10 lg:px-8">
        <div className="rounded-2xl border border-line bg-white p-8 text-center">
          <h1 className="font-serif text-2xl text-foreground">
            Sección exclusiva de administración
          </h1>
          <p className="mt-3 text-sm text-muted">
            Tu cuenta no tiene permisos para acceder a la configuración del
            sitio.
          </p>
          <Link
            href="/admin/banners"
            className="mt-6 inline-flex items-center justify-center rounded-full bg-brand-blue px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-blue-dark"
          >
            Volver al panel
          </Link>
        </div>
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="mx-auto w-full max-w-4xl px-5 py-10 lg:px-8">
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6">
          <p role="alert" className="text-sm text-red-700">
            No pudimos cargar la configuración del sitio.
          </p>
          <button
            type="button"
            onClick={() => {
              setStatus("loading");
              setAttempt((current) => current + 1);
            }}
            className="mt-4 inline-flex cursor-pointer items-center justify-center rounded-full bg-brand-blue px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-blue-dark"
          >
            Reintentar
          </button>
        </div>
      </div>
    );
  }

  if (status === "loading" || !settings) {
    return (
      <div className="mx-auto w-full max-w-4xl px-5 py-10 lg:px-8">
        <p className="text-sm text-muted">Cargando configuración...</p>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-4xl px-5 py-10 lg:px-8">
      <header>
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brand-blue">
          Panel
        </p>
        <h1 className="mt-1 font-serif text-3xl text-foreground">
          Configuración
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-muted">
          Administrá los correos receptores, el WhatsApp, las credenciales de
          donación y las cuentas de editor.
        </p>
      </header>

      <div className="mt-8 flex flex-col gap-6">
        <ContactSettingsForm initial={settings.contact} />
        <WhatsAppSettingsForm initial={settings.whatsappPhone} />
        <DonationSettingsForm initial={settings.donations} />
        <EditorsManager />
      </div>
    </div>
  );
}
