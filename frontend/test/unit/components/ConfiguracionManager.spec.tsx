import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ConfiguracionManager from "@/components/admin/ConfiguracionManager";
import { getAdminSettings } from "@/lib/settings";
import { getUsers } from "@/lib/users";

const router = vi.hoisted(() => ({ replace: vi.fn() }));
const settingsApi = vi.hoisted(() => ({ getAdminSettings: vi.fn() }));
const usersApi = vi.hoisted(() => ({ getUsers: vi.fn() }));

vi.mock("next/navigation", () => ({
  useRouter: () => router,
}));

vi.mock("@/lib/settings", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/settings")>();
  return { ...actual, ...settingsApi };
});

vi.mock("@/lib/users", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/users")>();
  return { ...actual, ...usersApi };
});

const mockedGetAdminSettings = vi.mocked(getAdminSettings);
const mockedGetUsers = vi.mocked(getUsers);

describe("ConfiguracionManager", () => {
  beforeEach(() => {
    mockedGetAdminSettings.mockResolvedValue({
      contact: {
        corporateEmail: "info@example.com",
        volunteerEmail: "voluntarios@example.com",
        donationEmail: "donaciones@example.com",
      },
      whatsappPhone: "5491112345678",
      donations: {
        mercadoPago: {
          configured: false,
          updatedAt: null,
          source: null,
        },
        transfer: {
          bankName: "Banco Galicia",
          accountType: null,
          accountNumber: "0000604 6689-8",
          cbu: "0070689220000000604688",
          alias: "MANOS.EN.ACCION.GAL",
          legalName: "Asociación Civil Manos en Acción",
          cuit: "30-71154835-8",
          holder: null,
          donarOnlineUrl: "https://donaronline.org/manos-en-accion",
          helpUrl: null,
        },
      },
    });
    mockedGetUsers.mockResolvedValue([]);
  });

  it("carga y muestra todas las secciones de configuración", async () => {
    render(<ConfiguracionManager />);

    expect(
      await screen.findByRole("heading", { name: "Configuración" }),
    ).toBeInTheDocument();

    expect(mockedGetAdminSettings).toHaveBeenCalledTimes(1);

    expect(
      screen.getByRole("heading", { name: "Contacto" }),
    ).toBeInTheDocument();
    expect(
      screen.getByLabelText("Correo para consultas empresariales"),
    ).toHaveValue("info@example.com");
    expect(
      screen.getByRole("heading", { name: "WhatsApp" }),
    ).toBeInTheDocument();
    expect(
      screen.getByLabelText("Número de WhatsApp"),
    ).toHaveValue("5491112345678");
    expect(
      screen.getByRole("heading", { name: "Donaciones" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Editores" }),
    ).toBeInTheDocument();
  });

  it("muestra un error y permite reintentar", async () => {
    mockedGetAdminSettings.mockRejectedValue(new Error("boom"));
    render(<ConfiguracionManager />);

    await waitFor(() => {
      expect(mockedGetAdminSettings).toHaveBeenCalled();
    });

    expect(
      await screen.findByRole("alert"),
    ).toHaveTextContent("No pudimos cargar la configuración del sitio.");

    mockedGetAdminSettings.mockResolvedValueOnce({
      contact: {
        corporateEmail: null,
        volunteerEmail: null,
        donationEmail: null,
      },
      whatsappPhone: null,
      donations: {
        mercadoPago: { configured: false, updatedAt: null, source: null },
        transfer: {
          bankName: null,
          accountType: null,
          accountNumber: null,
          cbu: null,
          alias: null,
          legalName: null,
          cuit: null,
          holder: null,
          donarOnlineUrl: null,
          helpUrl: null,
        },
      },
    });

    fireEvent.click(screen.getByRole("button", { name: "Reintentar" }));

    await waitFor(() => {
      expect(mockedGetAdminSettings).toHaveBeenCalledTimes(2);
    });
    expect(
      await screen.findByRole("heading", { name: "Configuración" }),
    ).toBeInTheDocument();
  });
});
