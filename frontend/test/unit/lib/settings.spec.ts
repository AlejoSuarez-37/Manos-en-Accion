import { describe, expect, it, vi } from "vitest";
import {
  buildWhatsAppUrl,
  DEFAULT_DONATION_SETTINGS,
  getAdminSettings,
  getPublicSettings,
  normalizeWhatsAppPhone,
  updateContactSettings,
  updateMercadoPagoSettings,
  updateTransferSettings,
  updateWhatsAppSettings,
} from "@/lib/settings";

function jsonResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: vi.fn().mockResolvedValue(body),
  } as unknown as Response;
}

describe("settings", () => {
  it("normaliza los settings públicos y completa los valores faltantes", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse({
        whatsappPhone: " 5491112345678 ",
        donations: {
          bankName: " Banco Galicia ",
          alias: "MANOS.EN.ACCION.GAL",
        },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    await expect(getPublicSettings()).resolves.toEqual({
      whatsappPhone: "5491112345678",
      donations: {
        ...DEFAULT_DONATION_SETTINGS,
        bankName: "Banco Galicia",
        alias: "MANOS.EN.ACCION.GAL",
      },
    });
  });

  it("cae en los defaults actuales si falla el endpoint público", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(jsonResponse({}, 500)),
    );

    await expect(getPublicSettings()).resolves.toEqual({
      whatsappPhone: null,
      donations: DEFAULT_DONATION_SETTINGS,
    });
  });

  it("normaliza los settings de administración", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse({
        contact: {
          corporateEmail: " info@example.com ",
          volunteerEmail: null,
          donationEmail: " donaciones@example.com ",
        },
        whatsappPhone: "",
        donations: {
          mercadoPago: {
            configured: true,
            updatedAt: "2026-01-01T00:00:00.000Z",
            source: "environment",
          },
          transfer: {},
        },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    await expect(getAdminSettings()).resolves.toEqual({
      contact: {
        corporateEmail: "info@example.com",
        volunteerEmail: null,
        donationEmail: "donaciones@example.com",
      },
      whatsappPhone: null,
      donations: {
        mercadoPago: {
          configured: true,
          updatedAt: "2026-01-01T00:00:00.000Z",
          source: "environment",
        },
        transfer: DEFAULT_DONATION_SETTINGS,
      },
    });
  });

  it("actualiza correos, WhatsApp, Mercado Pago y transferencia", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({ corporateEmail: "a@b.com" }))
      .mockResolvedValueOnce(jsonResponse({ whatsappPhone: "54911" }))
      .mockResolvedValueOnce(jsonResponse({ configured: true }))
      .mockResolvedValueOnce(jsonResponse(DEFAULT_DONATION_SETTINGS));
    vi.stubGlobal("fetch", fetchMock);

    await updateContactSettings({
      corporateEmail: "a@b.com",
      volunteerEmail: "c@d.com",
      donationEmail: "e@f.com",
    });
    await updateWhatsAppSettings({ whatsappPhone: "54911" });
    await updateMercadoPagoSettings({ accessToken: "APP_USR-123" });
    await updateTransferSettings({
      bankName: "Banco Galicia",
      accountType: "",
      accountNumber: "",
      cbu: "",
      alias: "",
      legalName: "",
      cuit: "",
      holder: "",
      donarOnlineUrl: "",
      helpUrl: "",
    });

    const calls = fetchMock.mock.calls as [string, RequestInit][];

    expect(calls[0][0]).toMatch(/\/api\/settings\/contact$/);
    expect(calls[0][1].method).toBe("PUT");
    expect(calls[0][1].body).toBe(
      JSON.stringify({
        corporateEmail: "a@b.com",
        volunteerEmail: "c@d.com",
        donationEmail: "e@f.com",
      }),
    );
    expect(calls[1][0]).toMatch(/\/api\/settings\/whatsapp$/);
    expect(calls[2][0]).toMatch(/\/api\/settings\/donations\/mercadopago$/);
    expect(calls[3][0]).toMatch(/\/api\/settings\/donations\/transfer$/);
  });

  it("normaliza y construye el enlace de WhatsApp", () => {
    expect(normalizeWhatsAppPhone("+54 9 11 1234-5678")).toBe(
      "5491112345678",
    );
    expect(
      buildWhatsAppUrl("+54 9 11 1234-5678", "  Hola equipo  "),
    ).toBe(
      "https://wa.me/5491112345678?text=Hola+equipo",
    );
    expect(buildWhatsAppUrl("")).toBeNull();
  });
});
