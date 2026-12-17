import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import DonationSettingsForm from "@/components/admin/configuracion/DonationSettingsForm";
import {
  updateMercadoPagoSettings,
  updateTransferSettings,
} from "@/lib/settings";

const router = vi.hoisted(() => ({ replace: vi.fn() }));
const settingsApi = vi.hoisted(() => ({
  updateMercadoPagoSettings: vi.fn(),
  updateTransferSettings: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => router,
}));

vi.mock("@/lib/settings", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/settings")>();
  return { ...actual, ...settingsApi };
});

const mockedUpdateMercadoPago = vi.mocked(updateMercadoPagoSettings);
const mockedUpdateTransfer = vi.mocked(updateTransferSettings);

const initial = {
  mercadoPago: {
    configured: false,
    updatedAt: null,
    source: null,
  },
  transfer: {
    bankName: "Banco Galicia",
    accountType: "Cuenta corriente",
    accountNumber: "0000604 6689-8",
    cbu: "0070689220000000604688",
    alias: "MANOS.EN.ACCION.GAL",
    legalName: "Asociación Civil Manos en Acción",
    cuit: "30-71154835-8",
    holder: "Manos en Acción",
    donarOnlineUrl: "https://donaronline.org/manos-en-accion",
    helpUrl: "",
  },
};

describe("DonationSettingsForm", () => {
  beforeEach(() => {
    mockedUpdateMercadoPago.mockReset();
    mockedUpdateTransfer.mockReset();
  });

  it("guarda el access token de Mercado Pago sin mostrarlo", async () => {
    mockedUpdateMercadoPago.mockResolvedValue({ configured: true });

    render(<DonationSettingsForm initial={initial} />);

    fireEvent.change(screen.getByLabelText("Nuevo access token"), {
      target: { value: "APP_USR-123456789012345678901234" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Guardar token" }));

    await waitFor(() => {
      expect(mockedUpdateMercadoPago).toHaveBeenCalledWith({
        accessToken: "APP_USR-123456789012345678901234",
      });
    });
    expect(
      await screen.findByText(
        "Credenciales de Mercado Pago actualizadas correctamente.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Nuevo access token")).toHaveValue("");
  });

  it("guarda los datos de transferencia y enlaces", async () => {
    mockedUpdateTransfer.mockResolvedValue(initial.transfer);

    render(<DonationSettingsForm initial={initial} />);

    fireEvent.change(screen.getByLabelText("Alias"), {
      target: { value: "NUEVO.ALIAS" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: "Guardar datos de donación" }),
    );

    await waitFor(() => {
      expect(mockedUpdateTransfer).toHaveBeenCalledWith(
        expect.objectContaining({
          alias: "NUEVO.ALIAS",
          bankName: "Banco Galicia",
          helpUrl: "",
        }),
      );
    });
    expect(
      await screen.findByText(
        "Datos de transferencia y enlaces actualizados correctamente.",
      ),
    ).toBeInTheDocument();
  });

  it("rechaza URLs inválidas", () => {
    render(<DonationSettingsForm initial={initial} />);

    fireEvent.change(screen.getByLabelText("URL de Help"), {
      target: { value: "no-es-url" },
    });
    fireEvent.submit(
      screen
        .getByRole("button", { name: "Guardar datos de donación" })
        .closest("form")!,
    );

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Las URLs deben comenzar con http:// o https://.",
    );
    expect(mockedUpdateTransfer).not.toHaveBeenCalled();
  });
});
