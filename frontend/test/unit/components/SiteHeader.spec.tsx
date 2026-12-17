import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import SiteHeader from "@/components/SiteHeader";
import { getSiteLogo } from "@/lib/site-logo";

const siteLogoApi = vi.hoisted(() => ({ getSiteLogo: vi.fn() }));

vi.mock("@/lib/site-logo", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/site-logo")>();
  return { ...actual, ...siteLogoApi };
});

const mockedGetSiteLogo = vi.mocked(getSiteLogo);

const expectedLabels = [
  "Ejes de acción",
  "¿Quiénes somos?",
  "Contacto",
  "Noticias",
  "Gastronomía con Propósito",
  "¿Quienes nos Ayudan?",
  "Cómo sumar tus manos",
];

const expectedHrefs = [
  "/#ejes-de-accion",
  "/#quienes-somos",
  "/#contacto",
  "/noticias",
  "/talleres/gastronomia-con-proposito",
  "/#aliados",
  "/sumar_tus_manos",
];

describe("SiteHeader", () => {
  beforeEach(() => {
    mockedGetSiteLogo.mockReset();
    mockedGetSiteLogo.mockResolvedValue({
      imageUrl: null,
      updatedAt: null,
    });
  });

  it("muestra la navegación en el orden y con los hrefs esperados", () => {
    render(<SiteHeader />);

    const nav = screen.getByRole("navigation", {
      name: "Navegación principal",
    });
    const links = within(nav).getAllByRole("link");

    expect(links.map((link) => link.textContent)).toEqual(expectedLabels);
    expect(links.map((link) => link.getAttribute("href"))).toEqual(
      expectedHrefs,
    );
  });

  it("muestra el logo y el CTA de donación", () => {
    render(<SiteHeader />);

    expect(
      screen.getByRole("link", { name: "Manos en Acción — Inicio" }),
    ).toHaveAttribute("href", "/");
    expect(screen.getByAltText("Manos en Acción")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Quiero donar" }),
    ).toHaveAttribute("href", "/donaciones");
  });

  it("usa el logo personalizado cuando el sitio lo tiene configurado", async () => {
    mockedGetSiteLogo.mockResolvedValue({
      imageUrl: "https://cdn.test/site-logo/logo.png",
      updatedAt: "2026-01-15T12:00:00.000Z",
    });

    render(<SiteHeader />);

    await waitFor(() => {
      expect(screen.getByAltText("Manos en Acción")).toHaveAttribute(
        "src",
        "https://cdn.test/site-logo/logo.png",
      );
    });
  });

  it("abre el menú mobile con los mismos links y lo cierra al navegar", async () => {
    const user = userEvent.setup();
    render(<SiteHeader />);

    const toggle = screen.getByRole("button", {
      name: "Abrir menú de navegación",
    });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(
      screen.queryByRole("navigation", { name: "Navegación móvil" }),
    ).not.toBeInTheDocument();

    await user.click(toggle);

    expect(
      screen.getByRole("button", { name: "Cerrar menú de navegación" }),
    ).toHaveAttribute("aria-expanded", "true");

    const mobileNav = screen.getByRole("navigation", {
      name: "Navegación móvil",
    });
    const mobileLinks = within(mobileNav).getAllByRole("link");

    expect(mobileLinks.map((link) => link.textContent)).toEqual(expectedLabels);
    expect(mobileLinks.map((link) => link.getAttribute("href"))).toEqual(
      expectedHrefs,
    );

    await user.click(
      within(mobileNav).getByRole("link", { name: "Gastronomía con Propósito" }),
    );

    expect(
      screen.queryByRole("navigation", { name: "Navegación móvil" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Abrir menú de navegación" }),
    ).toHaveAttribute("aria-expanded", "false");
  });

  it("cierra el menú mobile con Escape y devuelve el foco al botón", async () => {
    const user = userEvent.setup();
    render(<SiteHeader />);

    await user.click(
      screen.getByRole("button", { name: "Abrir menú de navegación" }),
    );
    expect(
      screen.getByRole("navigation", { name: "Navegación móvil" }),
    ).toBeInTheDocument();

    await user.keyboard("{Escape}");

    expect(
      screen.queryByRole("navigation", { name: "Navegación móvil" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Abrir menú de navegación" }),
    ).toHaveFocus();
  });
});
