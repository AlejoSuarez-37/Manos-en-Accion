import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import FocusAreaDetail from "@/components/FocusAreaDetail";
import { ApiError } from "@/lib/api";
import { getFocusArea } from "@/lib/focus-areas";

vi.mock("@/lib/focus-areas", () => ({
  getFocusArea: vi.fn(),
}));

const mockedGetFocusArea = vi.mocked(getFocusArea);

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
      pdfUrl: "https://example.com/huerta.pdf",
      pdfName: "huerta.pdf",
      focusAreaId: "area-1",
    },
    {
      id: "arte",
      position: 2,
      title: "Taller de arte",
      description: "Exploramos distintas técnicas expresivas.",
      imageUrl: "/logo.jpg",
      pdfUrl: null,
      pdfName: null,
      focusAreaId: "area-1",
    },
  ],
};

describe("FocusAreaDetail", () => {
  beforeEach(() => {
    mockedGetFocusArea.mockReset();
  });

  it("muestra el eje, los talleres y el PDF cuando existe", async () => {
    mockedGetFocusArea.mockResolvedValue(area);
    render(<FocusAreaDetail focusAreaId="area-1" />);

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Educación",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Acompañamos trayectorias educativas."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        level: 2,
        name: "Taller de huerta",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        level: 2,
        name: "Taller de arte",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Taller de huerta" }),
    ).toHaveAttribute("href", "/talleres/huerta");
    expect(
      screen.getByRole("link", { name: "Taller de arte" }),
    ).toHaveAttribute("href", "/talleres/arte");
    expect(screen.getAllByRole("link", { name: "Ver programa" })).toHaveLength(
      2,
    );
    expect(
      screen.getAllByRole("link", { name: "Descargar PDF" }),
    ).toHaveLength(1);
    expect(
      screen.getByRole("link", { name: "Descargar PDF" }),
    ).toHaveAttribute("href", "https://example.com/huerta.pdf");
    expect(screen.getByText("huerta.pdf")).toBeInTheDocument();
  });

  it("muestra el estado no encontrado para un 404", async () => {
    mockedGetFocusArea.mockRejectedValue(new ApiError(404));
    render(<FocusAreaDetail focusAreaId="missing" />);

    expect(
      await screen.findByRole("heading", {
        name: "No encontramos este eje de acción.",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Volver a ejes de acción" }),
    ).toHaveAttribute("href", "/#ejes-de-accion");
  });

  it("muestra un error de carga para otros fallos", async () => {
    mockedGetFocusArea.mockRejectedValue(new ApiError(500));
    render(<FocusAreaDetail focusAreaId="area-1" />);

    expect(
      await screen.findByRole("heading", {
        name: "No pudimos cargar este eje de acción.",
      }),
    ).toBeInTheDocument();
  });
});
