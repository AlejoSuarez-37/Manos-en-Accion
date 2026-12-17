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
    expect(
      screen.getByRole("link", { name: "Logo del sitio" }),
    ).toHaveAttribute("href", "/admin/logo");
    expect(
      screen.getByRole("link", { name: "Redes sociales" }),
    ).toHaveAttribute("href", "/admin/redes");
    expect(
      screen.getByRole("link", { name: "Noticias" }),
    ).toHaveAttribute("href", "/admin/noticias");
    expect(
      screen.getByRole("link", { name: "Ejes de Acción" }),
    ).toHaveAttribute("href", "/admin/ejes");
    expect(
      screen.getByRole("link", { name: "Cuenta" }),
    ).toHaveAttribute("href", "/admin/cuenta");

    expect(
      screen.getByRole("link", { name: "Quiénes somos" }),
    ).toHaveAttribute("href", "/admin/quienes-somos");
    expect(
      screen.getByRole("link", { name: "Miembros del Equipo" }),
    ).toHaveAttribute("href", "/admin/equipo");
    expect(
      screen.getByRole("link", { name: "Marcas y Patrocinadores" }),
    ).toHaveAttribute("href", "/admin/marcas");
  });

  it("muestra Configuración como enlace para un administrador", () => {
    render(<AdminSidebar role="admin" />);

    expect(
      screen.getByRole("link", { name: "Configuración" }),
    ).toHaveAttribute("href", "/admin/configuracion");
  });

  it("no muestra Configuración para un editor, pero sí Cuenta", () => {
    render(<AdminSidebar role="editor" />);

    expect(
      screen.queryByRole("link", { name: "Configuración" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Cuenta" }),
    ).toHaveAttribute("href", "/admin/cuenta");
    expect(
      screen.getByRole("link", { name: "Quiénes somos" }),
    ).toHaveAttribute("href", "/admin/quienes-somos");
    expect(
      screen.getByRole("link", { name: "Logo del sitio" }),
    ).toHaveAttribute("href", "/admin/logo");
    expect(
      screen.getByRole("link", { name: "Redes sociales" }),
    ).toHaveAttribute("href", "/admin/redes");
  });

  it("abre y cierra el menú mobile", () => {
    render(<AdminSidebar role="admin" />);

    const openButton = screen.getByRole("button", {
      name: "Abrir menú de administración",
    });

    expect(openButton).toHaveAttribute("aria-expanded", "false");

    fireEvent.click(openButton);
    expect(openButton).toHaveAttribute("aria-expanded", "true");

    fireEvent.click(
      screen.getByRole("button", { name: /^Cerrar menú$/ }),
    );
    expect(openButton).toHaveAttribute("aria-expanded", "false");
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
