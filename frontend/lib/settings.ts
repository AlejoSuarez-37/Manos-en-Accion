import { api } from "./api";

export type PublicSettings = {
  whatsappPhone: string | null;
};

const DEFAULT_PUBLIC_SETTINGS: PublicSettings = {
  whatsappPhone: null,
};

export async function getPublicSettings(): Promise<PublicSettings> {
  try {
    const settings = await api<PublicSettings>("/api/settings/public");
    return {
      whatsappPhone:
        typeof settings.whatsappPhone === "string" && settings.whatsappPhone.trim()
          ? settings.whatsappPhone.trim()
          : null,
    };
  } catch {
    return DEFAULT_PUBLIC_SETTINGS;
  }
}

export function normalizeWhatsAppPhone(phone: string): string {
  return phone.replace(/[^\d]/g, "");
}

export function buildWhatsAppUrl(phone: string, message?: string): string | null {
  const normalized = normalizeWhatsAppPhone(phone);
  if (!normalized) return null;

  const url = new URL(`https://wa.me/${normalized}`);
  if (message?.trim()) {
    url.searchParams.set("text", message.trim());
  }

  return url.toString();
}
