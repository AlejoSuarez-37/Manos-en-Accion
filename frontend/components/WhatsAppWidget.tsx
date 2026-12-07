"use client";

import { useEffect, useState } from "react";
import { buildWhatsAppUrl, getPublicSettings } from "@/lib/settings";

const FALLBACK_PHONE = process.env.NEXT_PUBLIC_WHATSAPP_PHONE ?? "";

export default function WhatsAppWidget() {
  const [phone, setPhone] = useState<string | null>(
    FALLBACK_PHONE.trim() || null,
  );

  useEffect(() => {
    let active = true;

    getPublicSettings()
      .then((settings) => {
        if (!active) return;
        if (settings.whatsappPhone) {
          setPhone(settings.whatsappPhone);
        }
      })
      .catch(() => {
        // El fallback (si existe) ya fue aplicado en el estado inicial.
      });

    return () => {
      active = false;
    };
  }, []);

  if (!phone) return null;

  const href = buildWhatsAppUrl(phone);
  if (!href) return null;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Contactar por WhatsApp"
      title="Contactar por WhatsApp"
      className="fixed bottom-5 right-5 z-50 inline-flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg transition-transform hover:scale-105 hover:bg-[#1fb85a] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#25D366] focus-visible:ring-offset-2 sm:bottom-6 sm:right-6"
    >
      <WhatsAppIcon className="h-7 w-7" />
      <span className="sr-only">Abrir chat de WhatsApp</span>
    </a>
  );
}

function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M19.05 4.94A9.82 9.82 0 0 0 12.06 2a9.93 9.93 0 0 0-8.6 14.86L2 22l5.28-1.38A9.92 9.92 0 0 0 12.05 22h.01c5.48 0 9.94-4.46 9.94-9.94a9.88 9.88 0 0 0-2.95-7.12ZM12.06 20.33h-.01a8.25 8.25 0 0 1-4.2-1.15l-.3-.18-3.13.82.84-3.05-.2-.31a8.26 8.26 0 0 1-1.27-4.4c0-4.56 3.72-8.27 8.28-8.27a8.2 8.2 0 0 1 5.84 2.42 8.2 8.2 0 0 1 2.42 5.85c0 4.56-3.72 8.27-8.27 8.27Zm4.54-6.2c-.25-.12-1.47-.73-1.7-.81-.23-.08-.4-.12-.56.12-.17.25-.65.81-.8.98-.15.16-.29.18-.54.06-.25-.12-1.05-.39-2-1.24a7.5 7.5 0 0 1-1.39-1.73c-.14-.25-.01-.38.11-.51.11-.11.25-.29.37-.43.12-.15.17-.25.25-.41.08-.17.04-.31-.02-.43-.06-.12-.56-1.35-.77-1.85-.2-.48-.41-.41-.56-.42h-.48c-.17 0-.43.06-.66.31-.23.25-.87.85-.87 2.07s.89 2.4 1.01 2.57c.12.16 1.75 2.67 4.24 3.74.59.26 1.05.41 1.41.52.59.19 1.13.16 1.56.1.48-.07 1.47-.6 1.68-1.18.21-.58.21-1.08.15-1.18-.06-.1-.23-.16-.48-.29Z" />
    </svg>
  );
}
