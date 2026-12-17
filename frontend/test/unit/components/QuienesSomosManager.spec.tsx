import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import QuienesSomosManager from "@/components/admin/QuienesSomosManager";
import { ApiError } from "@/lib/api";
import {
  createMissionVision,
  deleteMissionVision,
  getMissionVision,
  updateMissionVision,
  type PublicMissionVision,
} from "@/lib/mission-vision";

const router = vi.hoisted(() => ({ replace: vi.fn() }));
const missionVisionApi = vi.hoisted(() => ({
  getMissionVision: vi.fn(),
  createMissionVision: vi.fn(),
  updateMissionVision: vi.fn(),
  deleteMissionVision: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => router,
}));

vi.mock("@/lib/mission-vision", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/lib/mission-vision")>();
  return { ...actual, ...missionVisionApi };
});

const mockedGetMissionVision = vi.mocked(getMissionVision);
const mockedCreateMissionVision = vi.mocked(createMissionVision);
const mockedUpdateMissionVision = vi.mocked(updateMissionVision);
const mockedDeleteMissionVision = vi.mocked(deleteMissionVision);

const existing: PublicMissionVision = {
  whoWeAre: "Somos una asociación civil.",
  mission: "Acompañamos trayectorias.",
  vision: "Construir oportunidades.",
  updatedAt: "2026-01-15T12:00:00.000Z",
};

const empty: PublicMissionVision = {
  whoWeAre: null,
  mission: null,
  vision: null,
  updatedAt: null,
};

describe("QuienesSomosManager", () => {
  beforeEach(() => {
    router.replace.mockReset();
    mockedGetMissionVision.mockReset();
    mockedCreateMissionVision.mockReset();
    mockedUpdateMissionVision.mockReset();
    mockedDeleteMissionVision.mockReset();
    mockedGetMissionVision.mockResolvedValue(existing);
  });

  it("carga y muestra los textos institucionales", async () => {
    render(<QuienesSomosManager />);

    expect(
      await screen.findByRole("heading", { name: "Quiénes somos" }),
    ).toBeInTheDocument();
    expect(
      await screen.findByLabelText("Quiénes somos"),
    ).toHaveValue(existing.whoWeAre);
    expect(screen.getByLabelText("Nuestra misión")).toHaveValue(
      existing.mission,
    );
    expect(screen.getByLabelText("Nuestra visión")).toHaveValue(
      existing.vision,
    );
    expect(
      screen.getByRole("heading", {
        name: "Editar información institucional",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Guardar cambios" }),
    ).toBeInTheDocument();
    expect(mockedGetMissionVision).toHaveBeenCalledTimes(1);
  });

  it("valida que los tres textos estén completos antes de crear", async () => {
    mockedGetMissionVision.mockResolvedValue(empty);
    render(<QuienesSomosManager />);

    expect(
      await screen.findByRole("heading", {
        name: "Crear información institucional",
      }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Crear información" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Completá los tres textos institucionales.",
    );
    expect(mockedCreateMissionVision).not.toHaveBeenCalled();
  });

  it("actualiza la información existente con los textos recortados", async () => {
    const saved: PublicMissionVision = {
      whoWeAre: "Nuevo quiénes somos.",
      mission: "Nueva misión.",
      vision: "Nueva visión.",
      updatedAt: "2026-02-01T12:00:00.000Z",
    };
    mockedUpdateMissionVision.mockResolvedValue(saved);

    render(<QuienesSomosManager />);
    await screen.findByLabelText("Quiénes somos");

    fireEvent.change(screen.getByLabelText("Quiénes somos"), {
      target: { value: "  Nuevo quiénes somos.  " },
    });
    fireEvent.change(screen.getByLabelText("Nuestra misión"), {
      target: { value: "Nueva misión." },
    });
    fireEvent.change(screen.getByLabelText("Nuestra visión"), {
      target: { value: "Nueva visión." },
    });
    fireEvent.click(screen.getByRole("button", { name: "Guardar cambios" }));

    await waitFor(() => {
      expect(mockedUpdateMissionVision).toHaveBeenCalledWith({
        whoWeAre: "Nuevo quiénes somos.",
        mission: "Nueva misión.",
        vision: "Nueva visión.",
      });
    });
    expect(mockedCreateMissionVision).not.toHaveBeenCalled();
    expect(await screen.findByRole("status")).toHaveTextContent(
      "Información institucional actualizada correctamente.",
    );
  });

  it("crea la información institucional cuando no existe", async () => {
    mockedGetMissionVision.mockResolvedValue(empty);
    mockedCreateMissionVision.mockResolvedValue(existing);

    render(<QuienesSomosManager />);
    await screen.findByRole("heading", {
      name: "Crear información institucional",
    });

    fireEvent.change(screen.getByLabelText("Quiénes somos"), {
      target: { value: existing.whoWeAre },
    });
    fireEvent.change(screen.getByLabelText("Nuestra misión"), {
      target: { value: existing.mission },
    });
    fireEvent.change(screen.getByLabelText("Nuestra visión"), {
      target: { value: existing.vision },
    });
    fireEvent.click(screen.getByRole("button", { name: "Crear información" }));

    await waitFor(() => {
      expect(mockedCreateMissionVision).toHaveBeenCalledWith({
        whoWeAre: existing.whoWeAre,
        mission: existing.mission,
        vision: existing.vision,
      });
    });
    expect(await screen.findByRole("status")).toHaveTextContent(
      "Información institucional creada correctamente.",
    );
    expect(
      screen.getByRole("heading", {
        name: "Editar información institucional",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Eliminar información" }),
    ).toBeInTheDocument();
  });

  it("elimina la información institucional después de confirmar", async () => {
    mockedDeleteMissionVision.mockResolvedValue(undefined);

    render(<QuienesSomosManager />);
    await screen.findByLabelText("Quiénes somos");

    fireEvent.click(
      screen.getByRole("button", { name: "Eliminar información" }),
    );
    expect(
      screen.getByText(/¿Eliminar la información institucional\?/),
    ).toBeInTheDocument();
    expect(mockedDeleteMissionVision).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Sí, eliminar" }));

    await waitFor(() => {
      expect(mockedDeleteMissionVision).toHaveBeenCalledTimes(1);
    });
    expect(await screen.findByRole("status")).toHaveTextContent(
      "Información institucional eliminada correctamente.",
    );
    expect(screen.getByLabelText("Quiénes somos")).toHaveValue("");
    expect(screen.getByLabelText("Nuestra misión")).toHaveValue("");
    expect(screen.getByLabelText("Nuestra visión")).toHaveValue("");
    expect(
      screen.getByRole("heading", {
        name: "Crear información institucional",
      }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Eliminar información" }),
    ).not.toBeInTheDocument();
  });

  it("muestra un error si falla el guardado", async () => {
    mockedUpdateMissionVision.mockRejectedValue(new ApiError(500));

    render(<QuienesSomosManager />);
    await screen.findByLabelText("Quiénes somos");

    fireEvent.click(screen.getByRole("button", { name: "Guardar cambios" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "No pudimos guardar la información institucional. Intentá de nuevo.",
    );
  });

  it("reintenta la carga después de un error", async () => {
    mockedGetMissionVision
      .mockRejectedValueOnce(new Error("network"))
      .mockResolvedValueOnce(existing);

    render(<QuienesSomosManager />);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "No pudimos cargar la información institucional.",
    );

    fireEvent.click(screen.getByRole("button", { name: "Reintentar" }));

    expect(await screen.findByLabelText("Quiénes somos")).toHaveValue(
      existing.whoWeAre,
    );
    expect(mockedGetMissionVision).toHaveBeenCalledTimes(2);
  });

  it("redirige al login cuando la sesión expiró", async () => {
    mockedGetMissionVision.mockRejectedValue(new ApiError(401));

    render(<QuienesSomosManager />);

    await waitFor(() => {
      expect(router.replace).toHaveBeenCalledWith("/login");
    });
  });
});
