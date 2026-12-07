import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import EquipoManager from "@/components/admin/EquipoManager";
import {
  createTeamMember,
  deleteTeamMember,
  getTeamMembers,
  updateTeamMember,
  type PublicTeamMember,
} from "@/lib/team";

const router = vi.hoisted(() => ({ replace: vi.fn() }));
const teamApi = vi.hoisted(() => ({
  getTeamMembers: vi.fn(),
  createTeamMember: vi.fn(),
  updateTeamMember: vi.fn(),
  deleteTeamMember: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => router,
}));

vi.mock("@/lib/team", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/team")>();
  return { ...actual, ...teamApi };
});

const mockedGetTeamMembers = vi.mocked(getTeamMembers);
const mockedCreateTeamMember = vi.mocked(createTeamMember);
const mockedUpdateTeamMember = vi.mocked(updateTeamMember);
const mockedDeleteTeamMember = vi.mocked(deleteTeamMember);

const member1: PublicTeamMember = {
  id: "team-1",
  position: 1,
  name: "Ana Pérez",
  role: "Coordinadora",
  bio: null,
  imageUrl: "/logo.jpg",
};

const member2: PublicTeamMember = {
  id: "team-2",
  position: 2,
  name: "Bruno Díaz",
  role: "Voluntario",
  bio: null,
  imageUrl: "/logo.jpg",
};

function imageFile(name = "ana.png", type = "image/png"): File {
  return new File(["imagen"], name, { type });
}

function chooseImage(file: File) {
  fireEvent.change(screen.getByLabelText("Imagen del miembro"), {
    target: { files: [file] },
  });
}

describe("EquipoManager", () => {
  beforeEach(() => {
    router.replace.mockReset();
    mockedGetTeamMembers.mockReset();
    mockedCreateTeamMember.mockReset();
    mockedUpdateTeamMember.mockReset();
    mockedDeleteTeamMember.mockReset();
    mockedGetTeamMembers.mockResolvedValue([member1, member2]);
    Object.defineProperty(URL, "createObjectURL", {
      configurable: true,
      value: vi.fn(() => "blob:preview"),
    });
    Object.defineProperty(URL, "revokeObjectURL", {
      configurable: true,
      value: vi.fn(),
    });
  });

  it("carga y muestra los miembros", async () => {
    render(<EquipoManager />);

    expect(await screen.findByText("Ana Pérez")).toBeInTheDocument();
    expect(screen.getByText("Bruno Díaz")).toBeInTheDocument();
    expect(mockedGetTeamMembers).toHaveBeenCalledTimes(1);
    expect(
      screen.getByRole("heading", { name: "Cargar miembro" }),
    ).toBeInTheDocument();
  });

  it("valida el nombre antes de crear", async () => {
    const user = userEvent.setup();
    render(<EquipoManager />);
    await screen.findByText("Ana Pérez");

    await user.click(screen.getByRole("button", { name: "Agregar miembro" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "El nombre es obligatorio.",
    );
    expect(mockedCreateTeamMember).not.toHaveBeenCalled();
  });

  it("rechaza imágenes con formato inválido", async () => {
    render(<EquipoManager />);
    await screen.findByText("Ana Pérez");

    chooseImage(imageFile("ana.gif", "image/gif"));

    expect(screen.getByRole("alert")).toHaveTextContent(
      "La imagen debe ser JPG, PNG o WebP.",
    );
  });

  it("crea un miembro con imagen y avisa el resultado", async () => {
    const user = userEvent.setup();
    const file = imageFile();
    mockedCreateTeamMember.mockResolvedValue(member2);

    render(<EquipoManager />);
    await screen.findByText("Ana Pérez");

    fireEvent.change(screen.getByLabelText("Nombre"), {
      target: { value: "Carla Ruiz" },
    });
    fireEvent.change(screen.getByLabelText("Rol o cargo"), {
      target: { value: "Voluntaria" },
    });
    chooseImage(file);

    await user.click(screen.getByRole("button", { name: "Agregar miembro" }));

    expect(mockedCreateTeamMember).toHaveBeenCalledWith(
      { name: "Carla Ruiz", role: "Voluntaria" },
      file,
    );
    expect(await screen.findByRole("status")).toHaveTextContent(
      "Miembro agregado correctamente.",
    );
  });

  it("edita el miembro seleccionado", async () => {
    const user = userEvent.setup();
    mockedUpdateTeamMember.mockResolvedValue({
      ...member1,
      name: "Ana Gómez",
    });

    render(<EquipoManager />);
    await screen.findByText("Ana Pérez");

    await user.click(
      screen.getByRole("button", { name: "Seleccionar miembro 1" }),
    );
    await user.click(
      screen.getByRole("button", { name: "Editar seleccionado" }),
    );

    expect(
      screen.getByRole("heading", { name: "Editar miembro" }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Nombre")).toHaveValue("Ana Pérez");

    fireEvent.change(screen.getByLabelText("Nombre"), {
      target: { value: "Ana Gómez" },
    });

    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));

    expect(mockedUpdateTeamMember).toHaveBeenCalledWith(
      "team-1",
      { name: "Ana Gómez", role: "Coordinadora" },
      null,
    );
    expect(await screen.findByRole("status")).toHaveTextContent(
      "Miembro actualizado correctamente.",
    );
  });

  it("elimina el miembro seleccionado después de confirmar", async () => {
    const user = userEvent.setup();
    mockedDeleteTeamMember.mockResolvedValue(undefined);

    render(<EquipoManager />);
    await screen.findByText("Ana Pérez");

    await user.click(
      screen.getByRole("button", { name: "Seleccionar miembro 1" }),
    );
    await user.click(
      screen.getByRole("button", { name: "Eliminar seleccionado" }),
    );

    expect(screen.getByText(/¿Eliminar a Ana Pérez\?/)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Sí, eliminar" }));

    expect(mockedDeleteTeamMember).toHaveBeenCalledWith("team-1");
    expect(await screen.findByRole("status")).toHaveTextContent(
      "Miembro eliminado correctamente.",
    );
    await waitFor(() => {
      expect(mockedGetTeamMembers).toHaveBeenCalledTimes(2);
    });
  });

  it("guarda el nuevo orden con las flechas", async () => {
    const user = userEvent.setup();
    mockedUpdateTeamMember.mockResolvedValue(member1);

    render(<EquipoManager />);
    await screen.findByText("Ana Pérez");

    await user.click(
      screen.getByRole("button", { name: "Mover miembro 1 a la derecha" }),
    );
    await user.click(screen.getByRole("button", { name: "Guardar orden" }));

    expect(mockedUpdateTeamMember).toHaveBeenCalledWith("team-1", {
      position: 2,
    });
    expect(mockedUpdateTeamMember).toHaveBeenCalledWith("team-2", {
      position: 1,
    });
    expect(await screen.findByRole("status")).toHaveTextContent(
      "Orden guardado correctamente.",
    );
  });

  it("permite reintentar cuando falla la carga", async () => {
    mockedGetTeamMembers
      .mockRejectedValueOnce(new Error("network"))
      .mockResolvedValueOnce([member1, member2]);

    render(<EquipoManager />);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "No pudimos cargar los miembros del equipo.",
    );

    fireEvent.click(screen.getByRole("button", { name: "Reintentar" }));

    expect(await screen.findByText("Ana Pérez")).toBeInTheDocument();
  });

  it("redirige al login cuando la sesión expiró", async () => {
    const { ApiError } = await import("@/lib/api");
    mockedGetTeamMembers.mockRejectedValue(new ApiError(401));

    render(<EquipoManager />);

    await waitFor(() => {
      expect(router.replace).toHaveBeenCalledWith("/login");
    });
  });
});
