import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import WorkshopDetail from "@/components/WorkshopDetail";
import { ApiError } from "@/lib/api";
import {
  getFocusArea,
  getWorkshop,
  resolveWorkshopId,
} from "@/lib/focus-areas";

vi.mock("@/lib/focus-areas", () => ({
  getFocusArea: vi.fn(),
  getWorkshop: vi.fn(),
  resolveWorkshopId: vi.fn(),
}));

const mockedGetWorkshop = vi.mocked(getWorkshop);
const mockedGetFocusArea = vi.mocked(getFocusArea);
const mockedResolveWorkshopId = vi.mocked(resolveWorkshopId);

const workshop = {
  id: "huerta",
  position: 1,
  title: "Taller de huerta",
  description: "Un espacio para aprender cultivo urbano.",
  imageUrl: "/logo.jpg",
  pdfUrl: "https://example.com/huerta.pdf",
  pdfName: "huerta.pdf",
  focusAreaId: "area-1",
};

const area = {
  id: "area-1",
  position: 1,
  name: "Educación",
  description: "Acompañamos trayectorias educativas.",
  imageUrl: "/logo.jpg",
  workshops: [
    workshop,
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

describe("WorkshopDetail", () => {
  beforeEach(() => {
    mockedGetWorkshop.mockReset();
    mockedGetFocusArea.mockReset();
    mockedResolveWorkshopId.mockReset();
    mockedResolveWorkshopId.mockImplementation(async (value) => value);
  });

  it("muestra el taller, su eje, el PDF y los otros talleres", async () => {
    mockedGetWorkshop.mockResolvedValue(workshop);
    mockedGetFocusArea.mockResolvedValue(area);
    render(<WorkshopDetail workshopId="huerta" />);

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Taller de huerta",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Un espacio para aprender cultivo urbano."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Volver a Educación" }),
    ).toHaveAttribute("href", "/ejes/area-1");
    expect(
      screen.getByRole("link", { name: "Educación" }),
    ).toHaveAttribute("href", "/ejes/area-1");
    expect(
      screen.getByRole("link", { name: "Descargar PDF" }),
    ).toHaveAttribute("href", "https://example.com/huerta.pdf");
    expect(screen.getByText("huerta.pdf")).toBeInTheDocument();

    expect(
      await screen.findByRole("heading", {
        name: "Más talleres de Educación",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Ver programa: Taller de arte" }),
    ).toHaveAttribute("href", "/talleres/arte");
    expect(
      screen.queryByRole("link", { name: "Ver programa: Taller de huerta" }),
    ).not.toBeInTheDocument();
  });

  it("muestra el taller aunque no pueda cargar su eje", async () => {
    mockedGetWorkshop.mockResolvedValue(workshop);
    mockedGetFocusArea.mockRejectedValue(new ApiError(500));
    render(<WorkshopDetail workshopId="huerta" />);

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Taller de huerta",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Volver a ejes de acción" }),
    ).toHaveAttribute("href", "/#ejes-de-accion");
    expect(
      screen.queryByRole("heading", { name: /Más talleres de/ }),
    ).not.toBeInTheDocument();
  });

  it("resuelve un slug antes de cargar el taller", async () => {
    mockedResolveWorkshopId.mockResolvedValue("gastronomia");
    mockedGetWorkshop.mockResolvedValue({
      ...workshop,
      id: "gastronomia",
      title: "Gastronomía con Propósito",
      focusAreaId: "area-3",
    });
    mockedGetFocusArea.mockResolvedValue({
      ...area,
      id: "area-3",
      name: "Proyectos Productivos",
      workshops: [],
    });
    render(<WorkshopDetail workshopId="gastronomia-con-proposito" />);

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Gastronomía con Propósito",
      }),
    ).toBeInTheDocument();
    expect(mockedResolveWorkshopId).toHaveBeenCalledWith(
      "gastronomia-con-proposito",
    );
    expect(mockedGetWorkshop).toHaveBeenCalledWith("gastronomia");
  });

  it("muestra no encontrado cuando el slug no resuelve", async () => {
    mockedResolveWorkshopId.mockRejectedValue(new ApiError(404));
    render(<WorkshopDetail workshopId="inexistente" />);

    expect(
      await screen.findByRole("heading", {
        name: "No encontramos este taller.",
      }),
    ).toBeInTheDocument();
    expect(mockedGetWorkshop).not.toHaveBeenCalled();
  });

  it("muestra el estado no encontrado para un 404", async () => {
    mockedGetWorkshop.mockRejectedValue(new ApiError(404));
    render(<WorkshopDetail workshopId="missing" />);

    expect(
      await screen.findByRole("heading", {
        name: "No encontramos este taller.",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Volver a ejes de acción" }),
    ).toHaveAttribute("href", "/#ejes-de-accion");
  });

  it("muestra un error de carga para otros fallos", async () => {
    mockedGetWorkshop.mockRejectedValue(new ApiError(500));
    render(<WorkshopDetail workshopId="huerta" />);

    expect(
      await screen.findByRole("heading", {
        name: "No pudimos cargar este taller.",
      }),
    ).toBeInTheDocument();
  });
});
