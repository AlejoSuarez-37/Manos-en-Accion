import { api } from "./api";

export type DonationTransferSettings = {
  bankName: string | null;
  accountType: string | null;
  accountNumber: string | null;
  cbu: string | null;
  alias: string | null;
  legalName: string | null;
  cuit: string | null;
  holder: string | null;
  donarOnlineUrl: string | null;
  helpUrl: string | null;
};

export const DEFAULT_DONATION_SETTINGS: DonationTransferSettings = {
  bankName: "Banco Galicia",
  accountType: null,
  accountNumber: "0000604 6689-8",
  cbu: "0070689220000000604688",
  alias: "MANOS.EN.ACCION.GAL",
  legalName: "Asociación Civil Manos en Acción para el Desarrollo Social",
  cuit: "30-71154835-8",
  holder: "Asociación Civil Manos en Acción para el Desarrollo Social",
  donarOnlineUrl:
    "https://donaronline.org/manos-en-accion/tus-manos-generan-cambios",
  helpUrl:
    "https://www.helpargentina.org/es/ong/dt/id/192/asociacion-civil-manos-en-accion-para-el-desarrollo-social",
};

export type PublicSettings = {
  whatsappPhone: string | null;
  donations: DonationTransferSettings;
};

export type AdminSettings = {
  contact: {
    corporateEmail: string | null;
    volunteerEmail: string | null;
    donationEmail: string | null;
  };
  whatsappPhone: string | null;
  donations: {
    mercadoPago: {
      configured: boolean;
      updatedAt: string | null;
      source: "database" | "environment" | null;
    };
    transfer: DonationTransferSettings;
  };
};

export type TransferSettingsInput = {
  bankName: string;
  accountType: string;
  accountNumber: string;
  cbu: string;
  alias: string;
  legalName: string;
  cuit: string;
  holder: string;
  donarOnlineUrl: string;
  helpUrl: string;
};

const DEFAULT_PUBLIC_SETTINGS: PublicSettings = {
  whatsappPhone: null,
  donations: DEFAULT_DONATION_SETTINGS,
};

const transferFields = [
  "bankName",
  "accountType",
  "accountNumber",
  "cbu",
  "alias",
  "legalName",
  "cuit",
  "holder",
  "donarOnlineUrl",
  "helpUrl",
] as const satisfies readonly (keyof DonationTransferSettings)[];

function toNullableText(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function normalizeTransfer(
  value: Partial<DonationTransferSettings> | null | undefined,
): DonationTransferSettings {
  return Object.fromEntries(
    transferFields.map((field) => [
      field,
      toNullableText(value?.[field]) ?? DEFAULT_DONATION_SETTINGS[field],
    ]),
  ) as DonationTransferSettings;
}

export async function getPublicSettings(): Promise<PublicSettings> {
  try {
    const settings = await api<Partial<PublicSettings>>("/api/settings/public");
    return {
      whatsappPhone: toNullableText(settings.whatsappPhone),
      donations: normalizeTransfer(settings.donations),
    };
  } catch {
    return DEFAULT_PUBLIC_SETTINGS;
  }
}

export async function getAdminSettings(): Promise<AdminSettings> {
  const settings = await api<AdminSettings>("/api/settings/admin");

  return {
    contact: {
      corporateEmail: toNullableText(settings.contact?.corporateEmail),
      volunteerEmail: toNullableText(settings.contact?.volunteerEmail),
      donationEmail: toNullableText(settings.contact?.donationEmail),
    },
    whatsappPhone: toNullableText(settings.whatsappPhone),
    donations: {
      mercadoPago: {
        configured: Boolean(settings.donations?.mercadoPago?.configured),
        updatedAt: toNullableText(settings.donations?.mercadoPago?.updatedAt),
        source: settings.donations?.mercadoPago?.source ?? null,
      },
      transfer: normalizeTransfer(settings.donations?.transfer),
    },
  };
}

export function updateContactSettings(input: {
  corporateEmail: string;
  volunteerEmail: string;
  donationEmail: string;
}): Promise<{
  corporateEmail: string;
  volunteerEmail: string;
  donationEmail: string;
}> {
  return api("/api/settings/contact", {
    method: "PUT",
    body: JSON.stringify(input),
  });
}

export function updateWhatsAppSettings(input: {
  whatsappPhone: string;
}): Promise<{ whatsappPhone: string }> {
  return api("/api/settings/whatsapp", {
    method: "PUT",
    body: JSON.stringify(input),
  });
}

export function updateMercadoPagoSettings(input: {
  accessToken: string;
}): Promise<{ configured: true }> {
  return api("/api/settings/donations/mercadopago", {
    method: "PUT",
    body: JSON.stringify(input),
  });
}

export function updateTransferSettings(
  input: TransferSettingsInput,
): Promise<DonationTransferSettings> {
  return api("/api/settings/donations/transfer", {
    method: "PUT",
    body: JSON.stringify(input),
  });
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
