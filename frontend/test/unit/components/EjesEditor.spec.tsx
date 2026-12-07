import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import EjesEditor from "@/components/admin/EjesEditor";
import {
  createFocusArea,
  createWorkshop,
  updateFocusArea,
  updateWorkshop,
  type PublicFocusArea,
  type PublicWorkshop,
} from "@/lib/focus-areas";

const router = vi.hoisted(() => ({ replace: vi.fn() }));
const focusApi = vi.hoisted(() => ({
  createFocusArea: vi.fn(),
  updateFocusArea: vi.fn(),
  createWorkshop: vi.fn(),
  updateWorkshop: vi.fn(),
  deleteWorkshopPdf: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => router,
}));

vi.mock("@/lib/focus-areas", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/focus-areas")>();
  return { ...actual, ...focusApi };
});

const mockedCreateFocusArea = vi.mocked(createFocusArea);
const mockedUpdateFocusArea = vi.mocked(updateFocusArea);
const mockedCreateWorkshop = vi.mocked(createWorkshop);
const mockedUpdateWorkshop = vi.mocked(updateWorkshop);

const area: PublicFocusArea = {
  id: "area-1",
  position: 1,
  name: "Educación",
  description: "Acompañamos trayectorias educativas.",
  imageUrl: "/logo.jpg",
  workshops: [],
};

const area2: PublicFocusArea = {
  id: "area-2",
  position: 2,
  name: "Voluntariado",
  description: null,
  imageUrl: "/logo.jpg",
  workshops: [],
};

const workshop: PublicWorkshop = {
  id: "workshop-1",
  position: 1,
  title: "Taller de huerta",
  description: "Cultivo urbano.",
  imageUrl: "/logo.jpg",
  pdfUrl: null,
  pdfName: null,
  focusAreaId: "area-1",
};

function imageFile(name = "eje.png", type = "image/png"): File {
  return new File(["imagen"], name, { type });
}

function chooseImage(file: File) {
  fireEvent.change(screen.getByLabelText(/Imagen del/), {
    target: { files: [file] },
  });
}

describe("EjesEditor", () => {
  beforeEach(() => {
    router.replace.mockReset();
    mockedCreateFocusArea.mockReset();
    mockedUpdateFocusArea.mockReset();
    mockedCreateWorkshop.mockReset();
    mockedUpdateWorkshop.mockReset();
    Object.defineProperty(URL, "createObjectURL", {
      configurable: true,
      value: vi.fn(() => "blob:preview"),
    });
    Object.defineProperty(URL, "revokeObjectURL", {
      configurable: true,
      value: vi.fn(),
    });
  });

  it("alterna entre el formulario de eje y de taller", async () => {
    const user = userEvent.setup();
    render(
      <EjesEditor
        areas={[area, area2]}
        onSaved={vi.fn()}
        onCancelEdit={vi.fn()}
      />,
    );

    expect(
      screen.getByRole("heading", { name: "Nuevo eje de acción" }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Nombre")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Programa" }));

    expect(
      screen.getByRole("heading", { name: "Nuevo programa" }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Título")).toBeInTheDocument();
    expect(screen.getByLabelText("Eje de acción")).toBeInTheDocument();
    expect(screen.getByLabelText("Archivo PDF (opcional)")).toBeInTheDocument();
    expect(screen.queryByLabelText("Nombre")).not.toBeInTheDocument();
  });

  it("valida el nombre del eje antes de crear", async () => {
    const user = userEvent.setup();
    render(
      <EjesEditor
        areas={[area, area2]}
        onSaved={vi.fn()}
        onCancelEdit={vi.fn()}
      />,
    );

    await user.click(
      screen.getByRole("button", { name: "Crear eje de acción" }),
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "El nombre del eje es obligatorio.",
    );
    expect(mockedCreateFocusArea).not.toHaveBeenCalled();
  });

  it("rechaza imágenes con formato inválido", () => {
    render(
      <EjesEditor
        areas={[area, area2]}
        onSaved={vi.fn()}
        onCancelEdit={vi.fn()}
      />,
    );

    chooseImage(imageFile("eje.gif", "image/gif"));

    expect(screen.getByRole("alert")).toHaveTextContent(
      "La imagen debe ser JPG, PNG o WebP.",
    );
  });

  it("crea un eje con imagen y avisa el resultado", async () => {
    const user = userEvent.setup();
    const onSaved = vi.fn();
    const file = imageFile();
    mockedCreateFocusArea.mockResolvedValue(area);

    render(
      <EjesEditor areas={[area, area2]} onSaved={onSaved} onCancelEdit={vi.fn()} />,
    );

    fireEvent.change(screen.getByLabelText("Nombre"), {
      target: { value: "Educación" },
    });
    fireEvent.change(screen.getByLabelText("Descripción (opcional)"), {
      target: { value: "Una descripción" },
    });
    chooseImage(file);

    await user.click(
      screen.getByRole("button", { name: "Crear eje de acción" }),
    );

    expect(mockedCreateFocusArea).toHaveBeenCalledWith(
      { name: "Educación", description: "Una descripción" },
      file,
    );
    expect(onSaved).toHaveBeenCalled();
    expect(await screen.findByRole("status")).toHaveTextContent(
      "Eje de acción creado correctamente.",
    );
  });

  it("crea un taller asociado al eje por defecto", async () => {
    const user = userEvent.setup();
    const onSaved = vi.fn();
    const file = imageFile("taller.png");
    mockedCreateWorkshop.mockResolvedValue(workshop);

    render(
      <EjesEditor areas={[area, area2]} onSaved={onSaved} onCancelEdit={vi.fn()} />,
    );

    await user.click(screen.getByRole("button", { name: "Programa" }));
    fireEvent.change(screen.getByLabelText("Título"), {
      target: { value: "Taller de huerta" },
    });
    fireEvent.change(screen.getByLabelText("Descripción"), {
      target: { value: "Cultivo urbano." },
    });
    chooseImage(file);

    await user.click(screen.getByRole("button", { name: "Crear programa" }));

    expect(mockedCreateWorkshop).toHaveBeenCalledWith(
      {
        title: "Taller de huerta",
        description: "Cultivo urbano.",
        focusAreaId: "area-1",
        pdfName: null,
      },
      file,
      null,
    );
    expect(onSaved).toHaveBeenCalled();
    expect(await screen.findByRole("status")).toHaveTextContent(
      "Programa creado correctamente.",
    );
  });

  it("edita un eje existente", async () => {
    const user = userEvent.setup();
    const onSaved = vi.fn();
    const updated = { ...area, name: "Educación y cultura" };
    mockedUpdateFocusArea.mockResolvedValue(updated);

    render(
      <EjesEditor
        areas={[area, area2]}
        focusArea={area}
        onSaved={onSaved}
        onCancelEdit={vi.fn()}
      />,
    );

    expect(
      screen.getByRole("heading", { name: "Editar eje de acción" }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Nombre")).toHaveValue("Educación");

    fireEvent.change(screen.getByLabelText("Nombre"), {
      target: { value: "Educación y cultura" },
    });

    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));

    expect(mockedUpdateFocusArea).toHaveBeenCalledWith(
      "area-1",
      {
        name: "Educación y cultura",
        description: "Acompañamos trayectorias educativas.",
      },
      null,
    );
    expect(onSaved).toHaveBeenCalled();
    expect(await screen.findByRole("status")).toHaveTextContent(
      "Eje de acción actualizado correctamente.",
    );
  });

  it("edita un taller y permite cambiar de eje", async () => {
    const user = userEvent.setup();
    const onSaved = vi.fn();
    const updated = { ...workshop, focusAreaId: "area-2" };
    mockedUpdateWorkshop.mockResolvedValue(updated);

    render(
      <EjesEditor
        areas={[area, area2]}
        workshop={workshop}
        onSaved={onSaved}
        onCancelEdit={vi.fn()}
      />,
    );

    expect(
      screen.getByRole("heading", { name: "Editar programa" }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Título")).toHaveValue("Taller de huerta");

    await user.selectOptions(screen.getByLabelText("Eje de acción"), "area-2");

    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));

    expect(mockedUpdateWorkshop).toHaveBeenCalledWith(
      "workshop-1",
      {
        title: "Taller de huerta",
        description: "Cultivo urbano.",
        focusAreaId: "area-2",
        pdfName: null,
      },
      null,
      null,
    );
    expect(onSaved).toHaveBeenCalled();
    expect(await screen.findByRole("status")).toHaveTextContent(
      "Programa actualizado correctamente.",
    );
  });

  it("redirige al login cuando la sesión expiró", async () => {
    const user = userEvent.setup();
    const { ApiError } = await import("@/lib/api");
    mockedCreateFocusArea.mockRejectedValue(new ApiError(401));

    render(
      <EjesEditor areas={[area, area2]} onSaved={vi.fn()} onCancelEdit={vi.fn()} />,
    );

    fireEvent.change(screen.getByLabelText("Nombre"), {
      target: { value: "Educación" },
    });
    chooseImage(imageFile());

    await user.click(
      screen.getByRole("button", { name: "Crear eje de acción" }),
    );

    await waitFor(() => {
      expect(router.replace).toHaveBeenCalledWith("/login");
    });
  });
});
