import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import SiteHeader from "@/components/SiteHeader";

describe("SiteHeader", () => {
  it("muestra la navegación en el orden y con los hrefs esperados", () => {
    render(<SiteHeader />);

    const nav = screen.getByRole("navigation", {
      name: "Navegación principal",
    });
    const links = within(nav).getAllByRole("link");

    expect(links.map((link) => link.textContent)).toEqual([
      "Ejes de acción",
      "¿Quiénes somos?",
      "Contacto",
      "Noticias",
      "Administración",
    ]);
    expect(links.map((link) => link.getAttribute("href"))).toEqual([
      "/#ejes-de-accion",
      "/#quienes-somos",
      "/#contacto",
      "/noticias",
      "/login",
    ]);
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
});
