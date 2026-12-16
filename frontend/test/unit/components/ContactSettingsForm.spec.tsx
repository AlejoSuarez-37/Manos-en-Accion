import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ContactSettingsForm from "@/components/admin/configuracion/ContactSettingsForm";
import { updateContactSettings } from "@/lib/settings";

const router = vi.hoisted(() => ({ replace: vi.fn() }));
const settingsApi = vi.hoisted(() => ({ updateContactSettings: vi.fn() }));

vi.mock("next/navigation", () => ({
  useRouter: () => router,
}));

vi.mock("@/lib/settings", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/settings")>();
  return { ...actual, ...settingsApi };
});

const mockedUpdate = vi.mocked(updateContactSettings);

describe("ContactSettingsForm", () => {
  beforeEach(() => {
    mockedUpdate.mockReset();
  });

  it("envía las tres casillas y muestra la confirmación", async () => {
    mockedUpdate.mockResolvedValue({
      corporateEmail: "alianzas@example.com",
      volunteerEmail: "sumate@example.com",
      donationEmail: "donar@example.com",
    });

    render(
      <ContactSettingsForm
        initial={{
          corporateEmail: "info@example.com",
          volunteerEmail: "voluntarios@example.com",
          donationEmail: "donaciones@example.com",
        }}
      />,
    );

    fireEvent.change(
      screen.getByLabelText("Correo para consultas empresariales"),
      { target: { value: "alianzas@example.com" } },
    );
    fireEvent.change(
      screen.getByLabelText("Correo para consultas de voluntariado"),
      { target: { value: "sumate@example.com" } },
    );
    fireEvent.change(
      screen.getByLabelText("Correo para consultas sobre donaciones"),
      { target: { value: "donar@example.com" } },
    );
    fireEvent.click(screen.getByRole("button", { name: "Guardar correos" }));

    await waitFor(() => {
      expect(mockedUpdate).toHaveBeenCalledWith({
        corporateEmail: "alianzas@example.com",
        volunteerEmail: "sumate@example.com",
        donationEmail: "donar@example.com",
      });
    });
    expect(await screen.findByRole("status")).toHaveTextContent(
      "Correos receptores actualizados correctamente.",
    );
  });

  it("avisa si falta una casilla", () => {
    render(
      <ContactSettingsForm
        initial={{
          corporateEmail: "info@example.com",
          volunteerEmail: null,
          donationEmail: null,
        }}
      />,
    );

    fireEvent.submit(
      screen.getByRole("button", { name: "Guardar correos" }).closest("form")!,
    );

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Completá las tres casillas de correo.",
    );
    expect(mockedUpdate).not.toHaveBeenCalled();
  });
});
