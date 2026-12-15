import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import AdminShell from "@/components/admin/AdminShell";
import { ApiError } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";

const router = vi.hoisted(() => ({ replace: vi.fn() }));
const auth = vi.hoisted(() => ({ getCurrentUser: vi.fn(), logout: vi.fn() }));

vi.mock("next/navigation", () => ({
  useRouter: () => router,
}));

vi.mock("@/lib/auth", () => auth);

const mockedGetCurrentUser = vi.mocked(getCurrentUser);

const user = {
  id: "user-1",
  email: "admin@example.com",
  name: "Admin",
  role: "admin" as const,
};

describe("AdminShell", () => {
  beforeEach(() => {
    router.replace.mockReset();
    mockedGetCurrentUser.mockReset();
  });

  it("redirige al login cuando no hay sesión", async () => {
    mockedGetCurrentUser.mockRejectedValue(new ApiError(401));

    render(
      <AdminShell>
        <p>Contenido privado</p>
      </AdminShell>,
    );

    await waitFor(() => {
      expect(router.replace).toHaveBeenCalledWith("/login");
    });
    expect(screen.queryByText("Contenido privado")).not.toBeInTheDocument();
  });

  it("muestra el sidebar y el contenido con una sesión válida", async () => {
    mockedGetCurrentUser.mockResolvedValue(user);

    render(
      <AdminShell>
        <p>Contenido privado</p>
      </AdminShell>,
    );

    expect(
      await screen.findByRole("link", { name: /Volver a la página/ }),
    ).toHaveAttribute("href", "/");
    expect(
      screen.getByRole("link", { name: "Banners" }),
    ).toHaveAttribute("href", "/admin/banners");
    expect(
      screen.getByRole("link", { name: "Noticias" }),
    ).toHaveAttribute("href", "/admin/noticias");
    expect(
      screen.getByRole("link", { name: "Ejes de Acción" }),
    ).toHaveAttribute("href", "/admin/ejes");
    expect(
      screen.getByRole("link", { name: "Miembros del Equipo" }),
    ).toHaveAttribute("href", "/admin/equipo");
    expect(
      screen.getByRole("link", { name: "Marcas y Patrocinadores" }),
    ).toHaveAttribute("href", "/admin/marcas");
    expect(
      screen.getByRole("link", { name: "Configuración" }),
    ).toHaveAttribute("href", "/admin/configuracion");
    expect(screen.getByText("Contenido privado")).toBeInTheDocument();
  });

  it("no muestra Configuración cuando la sesión es de editor", async () => {
    mockedGetCurrentUser.mockResolvedValue({ ...user, role: "editor" });

    render(
      <AdminShell>
        <p>Contenido privado</p>
      </AdminShell>,
    );

    expect(
      await screen.findByRole("link", { name: /Volver a la página/ }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Configuración" }),
    ).not.toBeInTheDocument();
  });
});
