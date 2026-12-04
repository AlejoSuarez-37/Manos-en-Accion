import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import FocusAreasSection from "@/components/FocusAreasSection";
import { getFocusAreas } from "@/lib/focus-areas";

vi.mock("@/lib/focus-areas", () => ({
  getFocusAreas: vi.fn(),
}));

const mockedGetFocusAreas = vi.mocked(getFocusAreas);

const area = {
  id: "area-1",
  position: 1,
  name: "Educación",
  description: "Acompañamos trayectorias educativas.",
  imageUrl: "/logo.jpg",
  workshops: [
    {
      id: "huerta",
      position: 1,
      title: "Taller de huerta",
      description: "Un espacio para aprender cultivo urbano.",
      imageUrl: "/logo.jpg",
      pdfUrl: null,
      pdfName: null,
      focusAreaId: "area-1",
    },
  ],
};

describe("FocusAreasSection", () => {
  beforeEach(() => {
    mockedGetFocusAreas.mockReset();
  });

  it("enlaza la imagen, el nombre y los talleres al detalle", async () => {
    mockedGetFocusAreas.mockResolvedValue([area]);
    render(<FocusAreasSection />);

    expect(
      await screen.findByRole("link", {
        name: "Eje de acción: Educación",
      }),
    ).toHaveAttribute("href", "/ejes/area-1");
    expect(
      screen.getByRole("link", { name: "Educación" }),
    ).toHaveAttribute("href", "/ejes/area-1");
    expect(
      screen.getByRole("link", { name: "Taller de huerta" }),
    ).toHaveAttribute("href", "/ejes/area-1#taller-huerta");
  });

  it("muestra el estado vacío cuando no hay ejes", async () => {
    mockedGetFocusAreas.mockResolvedValue([]);
    render(<FocusAreasSection />);

    expect(
      await screen.findByText(
        "Todavía no hay ejes de acción publicados.",
      ),
    ).toBeInTheDocument();
  });

  it("muestra un error cuando falla la carga", async () => {
    mockedGetFocusAreas.mockRejectedValue(new Error("network"));
    render(<FocusAreasSection />);

    expect(
      await screen.findByText("No pudimos cargar los ejes de acción."),
    ).toBeInTheDocument();
  });
});
