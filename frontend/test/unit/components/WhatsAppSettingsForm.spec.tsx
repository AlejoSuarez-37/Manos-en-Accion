import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import WhatsAppSettingsForm from "@/components/admin/configuracion/WhatsAppSettingsForm";
import { updateWhatsAppSettings } from "@/lib/settings";

const router = vi.hoisted(() => ({ replace: vi.fn() }));
const settingsApi = vi.hoisted(() => ({ updateWhatsAppSettings: vi.fn() }));

vi.mock("next/navigation", () => ({
  useRouter: () => router,
}));

vi.mock("@/lib/settings", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/settings")>();
  return { ...actual, ...settingsApi };
});

const mockedUpdate = vi.mocked(updateWhatsAppSettings);

describe("WhatsAppSettingsForm", () => {
  beforeEach(() => {
    mockedUpdate.mockReset();
  });

  it("guarda el número y muestra los dígitos normalizados", async () => {
    mockedUpdate.mockResolvedValue({ whatsappPhone: "5491112345678" });

    render(<WhatsAppSettingsForm initial={null} />);

    fireEvent.change(screen.getByLabelText("Número de WhatsApp"), {
      target: { value: "+54 9 11 1234-5678" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Guardar número" }));

    await waitFor(() => {
      expect(mockedUpdate).toHaveBeenCalledWith({
        whatsappPhone: "+54 9 11 1234-5678",
      });
    });
    expect(await screen.findByRole("status")).toHaveTextContent(
      "Número de WhatsApp actualizado correctamente.",
    );
    expect(screen.getByLabelText("Número de WhatsApp")).toHaveValue(
      "5491112345678",
    );
  });

  it("rechaza un número vacío", () => {
    render(<WhatsAppSettingsForm initial={null} />);

    fireEvent.submit(
      screen.getByRole("button", { name: "Guardar número" }).closest("form")!,
    );

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Ingresá el número de WhatsApp de la organización.",
    );
    expect(mockedUpdate).not.toHaveBeenCalled();
  });
});
