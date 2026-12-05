import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import EjesManager from "@/components/admin/EjesManager";
import {
  deleteFocusArea,
  deleteWorkshop,
  getFocusAreas,
  updateFocusArea,
  updateWorkshop,
  type PublicFocusArea,
  type PublicWorkshop,
} from "@/lib/focus-areas";

const router = vi.hoisted(() => ({ replace: vi.fn() }));
const focusApi = vi.hoisted(() => ({
  getFocusAreas: vi.fn(),
  createFocusArea: vi.fn(),
  updateFocusArea: vi.fn(),
  deleteFocusArea: vi.fn(),
  createWorkshop: vi.fn(),
  updateWorkshop: vi.fn(),
  deleteWorkshop: vi.fn(),
  deleteWorkshopPdf: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => router,
}));

vi.mock("@/lib/focus-areas", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/focus-areas")>();
  return { ...actual, ...focusApi };
});

const mockedGetFocusAreas = vi.mocked(getFocusAreas);
const mockedUpdateFocusArea = vi.mocked(updateFocusArea);
const mockedUpdateWorkshop = vi.mocked(updateWorkshop);
const mockedDeleteFocusArea = vi.mocked(deleteFocusArea);
const mockedDeleteWorkshop = vi.mocked(deleteWorkshop);

const workshop1: PublicWorkshop = {
  id: "workshop-1",
  position: 1,
  title: "Taller de huerta",
  description: "Cultivo urbano.",
  imageUrl: "/logo.jpg",
  pdfUrl: null,
  pdfName: null,
  focusAreaId: "area-1",
};

const workshop2: PublicWorkshop = {
  id: "workshop-2",
  position: 2,
  title: "Taller de arte",
  description: "Técnicas expresivas.",
  imageUrl: "/logo.jpg",
  pdfUrl: "https://example.com/arte.pdf",
  pdfName: "arte.pdf",
  focusAreaId: "area-1",
};

const area1: PublicFocusArea = {
  id: "area-1",
  position: 1,
  name: "Educación",
  description: "Acompañamos trayectorias educativas.",
  imageUrl: "/logo.jpg",
  workshops: [workshop1, workshop2],
};

const area2: PublicFocusArea = {
  id: "area-2",
  position: 2,
  name: "Voluntariado",
  description: null,
  imageUrl: "/logo.jpg",
  workshops: [],
};

describe("EjesManager", () => {
  beforeEach(() => {
    router.replace.mockReset();
    mockedGetFocusAreas.mockReset();
    mockedUpdateFocusArea.mockReset();
    mockedUpdateWorkshop.mockReset();
    mockedDeleteFocusArea.mockReset();
    mockedDeleteWorkshop.mockReset();
    mockedGetFocusAreas.mockResolvedValue([area1, area2]);
    Object.defineProperty(URL, "createObjectURL", {
      configurable: true,
      value: vi.fn(() => "blob:preview"),
    });
    Object.defineProperty(URL, "revokeObjectURL", {
      configurable: true,
      value: vi.fn(),
    });
  });

  it("carga y muestra los ejes con sus talleres", async () => {
    render(<EjesManager />);

    expect(await screen.findByText("Educación")).toBeInTheDocument();
    expect(screen.getByText("Voluntariado")).toBeInTheDocument();
    expect(screen.getByText("Taller de huerta")).toBeInTheDocument();
    expect(screen.getByText("Taller de arte")).toBeInTheDocument();
    expect(mockedGetFocusAreas).toHaveBeenCalledTimes(1);
    expect(
      screen.getByRole("heading", { name: "Nuevo eje de acción" }),
    ).toBeInTheDocument();
  });

  it("carga un eje en el editor al presionar Editar eje", async () => {
    const user = userEvent.setup();
    render(<EjesManager />);
    await screen.findByText("Educación");

    await user.click(
      screen.getAllByRole("button", { name: "Editar eje" })[0],
    );

    expect(
      await screen.findByRole("heading", { name: "Editar eje de acción" }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Nombre")).toHaveValue("Educación");
  });

  it("carga un taller en el editor al presionar Editar", async () => {
    const user = userEvent.setup();
    render(<EjesManager />);
    await screen.findByText("Taller de huerta");

    await user.click(screen.getAllByRole("button", { name: "Editar" })[0]);

    expect(
      await screen.findByRole("heading", { name: "Editar programa" }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Título")).toHaveValue("Taller de huerta");
  });

  it("elimina un taller después de confirmar", async () => {
    const user = userEvent.setup();
    mockedDeleteWorkshop.mockResolvedValue(undefined);

    render(<EjesManager />);
    await screen.findByText("Taller de huerta");

    await user.click(screen.getAllByRole("button", { name: "Eliminar" })[0]);
    expect(screen.getByText("¿Eliminar este programa?")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Sí, eliminar" }));

    expect(mockedDeleteWorkshop).toHaveBeenCalledWith("workshop-1");
    expect(await screen.findByRole("status")).toHaveTextContent(
      "Programa eliminado correctamente.",
    );
    await waitFor(() => {
      expect(mockedGetFocusAreas).toHaveBeenCalledTimes(2);
    });
  });

  it("muestra el conflicto al eliminar un eje con talleres", async () => {
    const user = userEvent.setup();
    const { ApiError } = await import("@/lib/api");
    mockedDeleteFocusArea.mockRejectedValue(new ApiError(409));

    render(<EjesManager />);
    await screen.findByText("Educación");

    await user.click(
      screen.getAllByRole("button", { name: "Eliminar eje" })[0],
    );
    await user.click(screen.getByRole("button", { name: "Sí, eliminar" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "No se puede eliminar el eje porque tiene programas asociados.",
    );
  });

  it("guarda el orden de los talleres con flechas", async () => {
    const user = userEvent.setup();
    mockedUpdateWorkshop.mockResolvedValue(workshop1);

    render(<EjesManager />);
    await screen.findByText("Taller de huerta");

    await user.click(
      screen.getByRole("button", {
        name: "Mover programas de Educación: bajar Taller de huerta",
      }),
    );
    await user.click(screen.getByRole("button", { name: "Guardar orden" }));

    expect(mockedUpdateWorkshop).toHaveBeenCalledWith("workshop-1", {
      position: 2,
    });
    expect(mockedUpdateWorkshop).toHaveBeenCalledWith("workshop-2", {
      position: 1,
    });
    expect(await screen.findByRole("status")).toHaveTextContent(
      "Orden guardado correctamente.",
    );
  });

  it("guarda el orden de los ejes con flechas", async () => {
    const user = userEvent.setup();
    mockedUpdateFocusArea.mockResolvedValue(area2);

    render(<EjesManager />);
    await screen.findByText("Educación");

    await user.click(
      screen.getByRole("button", {
        name: "Mover ejes: mover Voluntariado a la izquierda",
      }),
    );
    await user.click(screen.getByRole("button", { name: "Guardar orden" }));

    expect(mockedUpdateFocusArea).toHaveBeenCalledWith("area-2", {
      position: 1,
    });
    expect(mockedUpdateFocusArea).toHaveBeenCalledWith("area-1", {
      position: 2,
    });
  });

  it("muestra el estado vacío", async () => {
    mockedGetFocusAreas.mockResolvedValue([]);
    render(<EjesManager />);

    expect(
      await screen.findByText("Todavía no hay ejes de acción cargados."),
    ).toBeInTheDocument();
  });

  it("permite reintentar cuando falla la carga", async () => {
    mockedGetFocusAreas
      .mockRejectedValueOnce(new Error("network"))
      .mockResolvedValueOnce([area1, area2]);

    render(<EjesManager />);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "No pudimos cargar los ejes de acción.",
    );

    fireEvent.click(screen.getByRole("button", { name: "Reintentar" }));

    expect(await screen.findByText("Educación")).toBeInTheDocument();
  });

  it("redirige al login cuando la sesión expiró", async () => {
    const { ApiError } = await import("@/lib/api");
    mockedGetFocusAreas.mockRejectedValue(new ApiError(401));

    render(<EjesManager />);

    await waitFor(() => {
      expect(router.replace).toHaveBeenCalledWith("/login");
    });
  });
});
