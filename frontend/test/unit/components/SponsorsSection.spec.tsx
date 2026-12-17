import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import SponsorsSection from "@/components/SponsorsSection";
import { getSponsors } from "@/lib/sponsors";

vi.mock("@/lib/sponsors", () => ({
  getSponsors: vi.fn(),
}));

const mockedGetSponsors = vi.mocked(getSponsors);

const sponsors = Array.from({ length: 6 }, (_, index) => ({
  id: `sponsor-${index + 1}`,
  name: index === 0 ? "NORTE" : `Marca ${index + 1}`,
  websiteUrl:
    index === 0 ? "https://example.com/norte" : null,
  imageUrl: "/logo.jpg",
}));

describe("SponsorsSection", () => {
  beforeEach(() => {
    mockedGetSponsors.mockReset();
  });

  it("muestra el carrusel con sus logos y enlaces", async () => {
    mockedGetSponsors.mockResolvedValue(sponsors);
    render(<SponsorsSection />);

    await screen.findByRole("button", {
      name: "Nuestros Padrinos: marcas siguientes",
    });

    expect(
      screen.getByRole("heading", { name: "Nuestros Padrinos" }),
    ).toBeInTheDocument();

    expect(
      screen.getAllByRole("link", { name: "NORTE (sitio externo)" })[0],
    ).toHaveAttribute("href", "https://example.com/norte");

    expect(screen.getAllByAltText("NORTE")).not.toHaveLength(0);
  });

  it("muestra las flechas cuando hay más marcas que las visibles", async () => {
    mockedGetSponsors.mockResolvedValue(sponsors);
    render(<SponsorsSection />);

    expect(
      await screen.findByRole("button", {
        name: "Nuestros Padrinos: marcas siguientes",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: "Nuestros Padrinos: marcas anteriores",
      }),
    ).toBeInTheDocument();
  });

  it("repite el ciclo al avanzar varias veces con las flechas", async () => {
    mockedGetSponsors.mockResolvedValue(sponsors);
    const { container } = render(<SponsorsSection />);

    const next = await screen.findByRole("button", {
      name: "Nuestros Padrinos: marcas siguientes",
    });

    const track = () =>
      container.querySelector<HTMLElement>('[style*="translateX"]');
    const initial = track()?.style.transform;

    expect(initial).toBe("translateX(-120%)");

    for (let step = 0; step < 6; step += 1) {
      fireEvent.click(next);
    }

    expect(track()?.style.transform).not.toBe(initial);

    fireEvent.click(next);
    expect(track()?.style.transform).toBe(initial);
  });

  it("muestra el estado vacío cuando no hay marcas", async () => {
    mockedGetSponsors.mockResolvedValue([]);
    render(<SponsorsSection />);

    expect(
      await screen.findByText("Todavía no hay marcas publicadas."),
    ).toBeInTheDocument();
  });

  it("muestra un error y permite reintentar", async () => {
    mockedGetSponsors.mockRejectedValue(new Error("network"));
    render(<SponsorsSection />);

    expect(
      await screen.findByText("No pudimos cargar las marcas."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Reintentar" }),
    ).toBeInTheDocument();
  });
});
