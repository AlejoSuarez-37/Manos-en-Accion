import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import EditorsManager from "@/components/admin/EditorsManager";
import {
  createEditor,
  deleteEditor,
  getUsers,
  resetEditorPassword,
  updateEditor,
} from "@/lib/users";

const router = vi.hoisted(() => ({ replace: vi.fn() }));
const usersApi = vi.hoisted(() => ({
  getUsers: vi.fn(),
  createEditor: vi.fn(),
  updateEditor: vi.fn(),
  deleteEditor: vi.fn(),
  resetEditorPassword: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => router,
}));

vi.mock("@/lib/users", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/users")>();
  return { ...actual, ...usersApi };
});

const mockedGetUsers = vi.mocked(getUsers);
const mockedCreateEditor = vi.mocked(createEditor);
const mockedUpdateEditor = vi.mocked(updateEditor);
const mockedDeleteEditor = vi.mocked(deleteEditor);
const mockedResetPassword = vi.mocked(resetEditorPassword);

const admin = {
  id: "admin-1",
  email: "admin@example.com",
  name: "Admin",
  role: "admin" as const,
};

const editor = {
  id: "editor-1",
  email: "editor@example.com",
  name: "Editora",
  role: "editor" as const,
};

describe("EditorsManager", () => {
  beforeEach(() => {
    mockedGetUsers.mockResolvedValue([admin, editor]);
    mockedCreateEditor.mockReset();
    mockedUpdateEditor.mockReset();
    mockedDeleteEditor.mockReset();
    mockedResetPassword.mockReset();
  });

  it("lista solo editores y crea uno nuevo", async () => {
    mockedCreateEditor.mockResolvedValue({
      id: "editor-2",
      email: "nueva@example.com",
      name: "Nueva",
      role: "editor",
    });

    render(<EditorsManager />);

    expect(await screen.findByText("Editora")).toBeInTheDocument();
    expect(screen.queryByText("Admin")).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Nombre"), {
      target: { value: "Nueva" },
    });
    fireEvent.change(screen.getByLabelText("Correo electrónico"), {
      target: { value: "nueva@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Contraseña"), {
      target: { value: "PasswordSegura123" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Crear editor" }));

    await waitFor(() => {
      expect(mockedCreateEditor).toHaveBeenCalledWith({
        name: "Nueva",
        email: "nueva@example.com",
        password: "PasswordSegura123",
      });
    });
    expect(await screen.findByText("Nueva")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(
      "Editor Nueva creado correctamente.",
    );
  });

  it("edita un editor existente", async () => {
    mockedUpdateEditor.mockResolvedValue({
      ...editor,
      name: "Editora Actualizada",
      email: "actualizada@example.com",
    });

    render(<EditorsManager />);
    await screen.findByText("Editora");

    fireEvent.click(screen.getByRole("button", { name: "Editar" }));
    fireEvent.change(screen.getAllByLabelText("Nombre")[1], {
      target: { value: "Editora Actualizada" },
    });
    fireEvent.change(screen.getAllByLabelText("Correo electrónico")[1], {
      target: { value: "actualizada@example.com" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Guardar cambios" }));

    await waitFor(() => {
      expect(mockedUpdateEditor).toHaveBeenCalledWith("editor-1", {
        name: "Editora Actualizada",
        email: "actualizada@example.com",
      });
    });
    expect(
      await screen.findByText("Editora Actualizada"),
    ).toBeInTheDocument();
  });

  it("genera y muestra una contraseña temporal una sola vez", async () => {
    mockedResetPassword.mockResolvedValue({
      temporaryPassword: "TempPassword123456",
    });

    render(<EditorsManager />);
    await screen.findByText("Editora");

    fireEvent.click(
      screen.getByRole("button", { name: "Restablecer contraseña" }),
    );

    await waitFor(() => {
      expect(mockedResetPassword).toHaveBeenCalledWith("editor-1");
    });
    expect(await screen.findByText("TempPassword123456")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Copiar contraseña" }),
    ).toBeInTheDocument();
  });

  it("elimina un editor tras confirmar", async () => {
    mockedDeleteEditor.mockResolvedValue(undefined);

    render(<EditorsManager />);
    await screen.findByText("Editora");

    fireEvent.click(screen.getByRole("button", { name: "Eliminar" }));
    fireEvent.click(
      screen.getByRole("button", { name: "Confirmar baja" }),
    );

    await waitFor(() => {
      expect(mockedDeleteEditor).toHaveBeenCalledWith("editor-1");
    });
    await waitFor(() => {
      expect(screen.queryByText("Editora")).not.toBeInTheDocument();
    });
  });
});
