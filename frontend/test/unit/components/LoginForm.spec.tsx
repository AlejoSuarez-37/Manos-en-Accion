import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import LoginForm from "@/components/auth/LoginForm";
import { ApiError } from "@/lib/api";
import { getCurrentUser, login } from "@/lib/auth";

const router = vi.hoisted(() => ({ replace: vi.fn() }));
const auth = vi.hoisted(() => ({
  login: vi.fn(),
  getCurrentUser: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => router,
}));

vi.mock("@/lib/auth", () => auth);

const mockedLogin = vi.mocked(login);
const mockedGetCurrentUser = vi.mocked(getCurrentUser);

const user = {
  id: "user-1",
  email: "admin@example.com",
  name: "Admin",
  role: "admin" as const,
};

async function submitCredentials() {
  const userEventApi = userEvent.setup();
  render(<LoginForm />);

  await userEventApi.type(
    screen.getByLabelText("Correo electrónico"),
    "admin@example.com",
  );
  await userEventApi.type(
    screen.getByLabelText("Contraseña"),
    "secreto",
  );
  await userEventApi.click(
    screen.getByRole("button", { name: "Ingresar" }),
  );
}

describe("LoginForm", () => {
  beforeEach(() => {
    router.replace.mockReset();
    mockedLogin.mockReset();
    mockedGetCurrentUser.mockReset();
    mockedGetCurrentUser.mockRejectedValue(new ApiError(401));
  });

  it("inicia sesión y redirige al panel", async () => {
    mockedLogin.mockResolvedValue(user);

    await submitCredentials();

    await waitFor(() => {
      expect(router.replace).toHaveBeenCalledWith("/admin");
    });
    expect(mockedLogin).toHaveBeenCalledWith({
      email: "admin@example.com",
      password: "secreto",
    });
  });

  it("muestra un error cuando las credenciales son inválidas", async () => {
    mockedLogin.mockRejectedValue(new ApiError(401));

    await submitCredentials();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Correo o contraseña incorrectos.",
    );
    expect(router.replace).not.toHaveBeenCalled();
  });

  it("redirige si ya hay una sesión activa", async () => {
    mockedGetCurrentUser.mockResolvedValue(user);

    render(<LoginForm />);

    await waitFor(() => {
      expect(router.replace).toHaveBeenCalledWith("/admin");
    });
  });
});
