import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import SponsorsSection from "@/components/SponsorsSection";
import { getSponsors } from "@/lib/sponsors";

vi.mock("@/lib/sponsors", () => ({
  getSponsors: vi.fn(),
}));

const mockedGetSponsors = vi.mocked(getSponsors);

const corporate = Array.from({ length: 6 }, (_, index) => ({
  id: `corporate-${index + 1}`,
  name: index === 0 ? "NORTE" : `Empresa ${index + 1}`,
  category: "corporate_support" as const,
  websiteUrl:
    index === 0 ? "https://example.com/norte" : null,
  imageUrl: "/logo.jpg",
}));

const friends = Array.from({ length: 6 }, (_, index) => ({
  id: `friend-${index + 1}`,
  name: index === 0 ? "RAÍZ" : `Organización ${index + 1}`,
  category: "friend_organizations" as const,
  websiteUrl:
    index === 0 ? "https://example.com/raiz" : null,
  imageUrl: "/logo.jpg",
}));

function mockByCategory(
  corporateData = corporate,
  friendsData = friends,
) {
  mockedGetSponsors.mockImplementation((category) =>
    Promise.resolve(
      category === "friend_organizations" ? friendsData : corporateData,
    ),
  );
}

describe("SponsorsSection", () => {
  beforeEach(() => {
    mockedGetSponsors.mockReset();
  });

  it("muestra ambas categorías con sus logos y enlaces", async () => {
    mockByCategory();
    render(<SponsorsSection />);

    await screen.findByRole("button", {
      name: "Apoyo Corporativo: marcas siguientes",
    });

    expect(
      screen.getByRole("heading", { name: "Apoyo Corporativo" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "ONGs y Organismos Amigos" }),
    ).toBeInTheDocument();

    expect(
      screen.getAllByRole("link", { name: "NORTE (sitio externo)" })[0],
    ).toHaveAttribute("href", "https://example.com/norte");
    expect(
      screen.getAllByRole("link", { name: "RAÍZ (sitio externo)" })[0],
    ).toHaveAttribute("href", "https://example.com/raiz");

    expect(screen.getAllByAltText("NORTE")).not.toHaveLength(0);
    expect(screen.getAllByAltText("RAÍZ")).not.toHaveLength(0);
  });

  it("muestra las flechas cuando hay más marcas que las visibles", async () => {
    mockByCategory();
    render(<SponsorsSection />);

    expect(
      await screen.findByRole("button", {
        name: "Apoyo Corporativo: marcas siguientes",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: "ONGs y Organismos Amigos: marcas anteriores",
      }),
    ).toBeInTheDocument();
  });

  it("repite el ciclo al avanzar varias veces con las flechas", async () => {
    mockByCategory();
    const { container } = render(<SponsorsSection />);

    const next = await screen.findByRole("button", {
      name: "Apoyo Corporativo: marcas siguientes",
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
    mockByCategory([], []);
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
