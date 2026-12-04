import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import AdminSidebar from "@/components/admin/AdminSidebar";
import { logout } from "@/lib/auth";

const auth = vi.hoisted(() => ({ logout: vi.fn() }));
const locationReplace = vi.fn();

vi.mock("@/lib/auth", () => auth);

const mockedLogout = vi.mocked(logout);

describe("AdminSidebar", () => {
  beforeEach(() => {
    locationReplace.mockReset();
    vi.stubGlobal("location", { replace: locationReplace });
    mockedLogout.mockReset();
  });

  it("vuelve a la página pública, enlaza a Banners y deja el resto inerte", () => {
    render(<AdminSidebar role="admin" />);

    expect(
      screen.getByLabelText("Navegación de administración"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /Volver a la página/ }),
    ).toHaveAttribute("href", "/");
    expect(
      screen.getByRole("link", { name: "Banners" }),
    ).toHaveAttribute("href", "/admin/banners");

    for (const name of ["Noticias", "Ejes de Acción", "Miembros del Equipo"]) {
      expect(screen.getByRole("button", { name })).toHaveAttribute(
        "aria-disabled",
        "true",
      );
    }
  });

  it("muestra Configuración para un administrador", () => {
    render(<AdminSidebar role="admin" />);

    expect(
      screen.getByRole("button", { name: "Configuración" }),
    ).toHaveAttribute("aria-disabled", "true");
  });

  it("no muestra Configuración para un editor", () => {
    render(<AdminSidebar role="editor" />);

    expect(
      screen.queryByRole("button", { name: "Configuración" }),
    ).not.toBeInTheDocument();
  });

  it("cierra sesión y redirige al login", async () => {
    mockedLogout.mockResolvedValue(undefined);

    render(<AdminSidebar role="admin" />);

    fireEvent.click(screen.getByRole("button", { name: "Cerrar sesión" }));

    await waitFor(() => {
      expect(mockedLogout).toHaveBeenCalledTimes(1);
    });
    await waitFor(() => {
      expect(locationReplace).toHaveBeenCalledWith("/login");
    });
  });

  it("muestra un error si falla el cierre de sesión", async () => {
    mockedLogout.mockRejectedValue(new Error("falló"));

    render(<AdminSidebar role="admin" />);

    fireEvent.click(screen.getByRole("button", { name: "Cerrar sesión" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "No pudimos cerrar sesión. Intentá de nuevo.",
    );
    expect(locationReplace).not.toHaveBeenCalled();
    expect(
      screen.getByRole("button", { name: "Cerrar sesión" }),
    ).toBeEnabled();
  });
});
