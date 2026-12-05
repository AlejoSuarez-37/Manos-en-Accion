import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import AccountManager from "@/components/admin/AccountManager";
import { ApiError } from "@/lib/api";
import { changePassword } from "@/lib/auth";

const auth = vi.hoisted(() => ({ changePassword: vi.fn() }));

vi.mock("@/lib/auth", () => auth);

const mockedChangePassword = vi.mocked(changePassword);

function fillForm({
  current = "claveActual123",
  next = "claveNueva123",
  confirm = next,
}: {
  current?: string;
  next?: string;
  confirm?: string;
} = {}) {
  fireEvent.change(screen.getByLabelText("Contraseña actual"), {
    target: { value: current },
  });
  fireEvent.change(screen.getByLabelText("Nueva contraseña"), {
    target: { value: next },
  });
  fireEvent.change(screen.getByLabelText("Repetir nueva contraseña"), {
    target: { value: confirm },
  });
}

describe("AccountManager", () => {
  beforeEach(() => {
    mockedChangePassword.mockReset();
  });

  it("muestra el formulario de cambio de contraseña", () => {
    render(<AccountManager />);

    expect(
      screen.getByRole("heading", { name: "Cuenta" }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Contraseña actual")).toBeInTheDocument();
    expect(screen.getByLabelText("Nueva contraseña")).toBeInTheDocument();
    expect(
      screen.getByLabelText("Repetir nueva contraseña"),
    ).toBeInTheDocument();
  });

  it("envía los datos y muestra la confirmación", async () => {
    mockedChangePassword.mockResolvedValue({ message: "Password updated" });

    render(<AccountManager />);
    fillForm();
    fireEvent.click(screen.getByRole("button", { name: "Guardar contraseña" }));

    await waitFor(() => {
      expect(mockedChangePassword).toHaveBeenCalledWith({
        currentPassword: "claveActual123",
        newPassword: "claveNueva123",
      });
    });
    expect(await screen.findByRole("status")).toHaveTextContent(
      "Contraseña actualizada correctamente.",
    );
    expect(screen.getByLabelText("Contraseña actual")).toHaveValue("");
    expect(screen.getByLabelText("Nueva contraseña")).toHaveValue("");
  });

  it("rechaza contraseñas nuevas que no coinciden", () => {
    render(<AccountManager />);
    fillForm({ confirm: "otraClave1234" });
    fireEvent.click(screen.getByRole("button", { name: "Guardar contraseña" }));

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Las contraseñas nuevas no coinciden.",
    );
    expect(mockedChangePassword).not.toHaveBeenCalled();
  });

  it("rechaza una contraseña nueva demasiado corta", () => {
    render(<AccountManager />);
    fillForm({ next: "corta", confirm: "corta" });
    fireEvent.click(screen.getByRole("button", { name: "Guardar contraseña" }));

    expect(screen.getByRole("alert")).toHaveTextContent(
      "La nueva contraseña debe tener al menos 12 caracteres.",
    );
    expect(mockedChangePassword).not.toHaveBeenCalled();
  });

  it("avisa cuando la contraseña actual es incorrecta", async () => {
    mockedChangePassword.mockRejectedValue(new ApiError(401));

    render(<AccountManager />);
    fillForm();
    fireEvent.click(screen.getByRole("button", { name: "Guardar contraseña" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "La contraseña actual no es correcta.",
    );
  });

  it("muestra un error genérico ante un fallo inesperado", async () => {
    mockedChangePassword.mockRejectedValue(new Error("boom"));

    render(<AccountManager />);
    fillForm();
    fireEvent.click(screen.getByRole("button", { name: "Guardar contraseña" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "No pudimos actualizar la contraseña. Intentá de nuevo en unos minutos.",
    );
  });
});
