import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import AdminSidebar from "@/components/admin/AdminSidebar";
import { logout } from "@/lib/auth";

const router = vi.hoisted(() => ({ replace: vi.fn() }));
const auth = vi.hoisted(() => ({ logout: vi.fn() }));

vi.mock("next/navigation", () => ({
  useRouter: () => router,
}));

vi.mock("@/lib/auth", () => auth);

const mockedLogout = vi.mocked(logout);

describe("AdminSidebar", () => {
  beforeEach(() => {
    router.replace.mockReset();
    mockedLogout.mockReset();
  });

  it("vuelve a la página pública y deja Banners sin funcionalidad", () => {
    render(<AdminSidebar />);

    expect(
      screen.getByLabelText("Navegación de administración"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /Volver a la página/ }),
    ).toHaveAttribute("href", "/");
    expect(
      screen.getByRole("button", { name: "Banners" }),
    ).toHaveAttribute("aria-disabled", "true");
  });

  it("cierra sesión y redirige al login", async () => {
    mockedLogout.mockResolvedValue(undefined);

    render(<AdminSidebar />);

    fireEvent.click(screen.getByRole("button", { name: "Cerrar sesión" }));

    await waitFor(() => {
      expect(mockedLogout).toHaveBeenCalledTimes(1);
    });
    await waitFor(() => {
      expect(router.replace).toHaveBeenCalledWith("/login");
    });
  });

  it("muestra un error si falla el cierre de sesión", async () => {
    mockedLogout.mockRejectedValue(new Error("falló"));

    render(<AdminSidebar />);

    fireEvent.click(screen.getByRole("button", { name: "Cerrar sesión" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "No pudimos cerrar sesión. Intentá de nuevo.",
    );
    expect(router.replace).not.toHaveBeenCalled();
    expect(
      screen.getByRole("button", { name: "Cerrar sesión" }),
    ).toBeEnabled();
  });
});
