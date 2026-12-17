import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import RedesManager from "@/components/admin/RedesManager";
import {
  createSocialLink,
  deleteSocialLink,
  getSocialLinks,
  updateSocialLink,
  type PublicSocialLink,
} from "@/lib/social-links";

const router = vi.hoisted(() => ({ replace: vi.fn() }));
const socialLinksApi = vi.hoisted(() => ({
  getSocialLinks: vi.fn(),
  createSocialLink: vi.fn(),
  updateSocialLink: vi.fn(),
  deleteSocialLink: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => router,
}));

vi.mock("@/lib/social-links", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/social-links")>();
  return { ...actual, ...socialLinksApi };
});

const mockedGetSocialLinks = vi.mocked(getSocialLinks);
const mockedCreateSocialLink = vi.mocked(createSocialLink);
const mockedUpdateSocialLink = vi.mocked(updateSocialLink);
const mockedDeleteSocialLink = vi.mocked(deleteSocialLink);

const youtube: PublicSocialLink = {
  id: "social-1",
  position: 1,
  name: "YouTube",
  url: "https://www.youtube.com/user/MANOSENACCIONARG",
  icon: "youtube",
};

const instagram: PublicSocialLink = {
  id: "social-2",
  position: 2,
  name: "Instagram",
  url: "https://www.instagram.com/manosenaccion/",
  icon: "instagram",
};

describe("RedesManager", () => {
  beforeEach(() => {
    router.replace.mockReset();
    mockedGetSocialLinks.mockReset();
    mockedCreateSocialLink.mockReset();
    mockedUpdateSocialLink.mockReset();
    mockedDeleteSocialLink.mockReset();
    mockedGetSocialLinks.mockResolvedValue([youtube, instagram]);
  });

  it("carga y muestra las redes sociales", async () => {
    render(<RedesManager />);

    expect(await screen.findByRole("button", { name: "Editar YouTube" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Editar Instagram" })).toBeInTheDocument();
    expect(mockedGetSocialLinks).toHaveBeenCalledTimes(1);
    expect(
      screen.getByRole("heading", { name: "Agregar red social" }),
    ).toBeInTheDocument();
  });

  it("valida el nombre y el enlace antes de guardar", async () => {
    const user = userEvent.setup();
    render(<RedesManager />);
    await screen.findByRole("button", { name: "Editar YouTube" });

    await user.click(screen.getByRole("button", { name: "Agregar red" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "El nombre es obligatorio.",
    );

    fireEvent.change(screen.getByLabelText("Nombre"), {
      target: { value: "TikTok" },
    });
    fireEvent.change(screen.getByLabelText("Enlace"), {
      target: { value: "ftp://example.com" },
    });
    await user.click(screen.getByRole("button", { name: "Agregar red" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Ingresá una URL válida que empiece con http o https.",
    );
    expect(mockedCreateSocialLink).not.toHaveBeenCalled();
  });

  it("crea una red social y avisa el resultado", async () => {
    const user = userEvent.setup();
    const created: PublicSocialLink = {
      id: "social-3",
      position: 3,
      name: "TikTok",
      url: "https://www.tiktok.com/@manosenaccion",
      icon: "tiktok",
    };
    mockedCreateSocialLink.mockResolvedValue(created);
    mockedGetSocialLinks
      .mockResolvedValueOnce([youtube, instagram])
      .mockResolvedValue([youtube, instagram, created]);

    render(<RedesManager />);
    await screen.findByRole("button", { name: "Editar YouTube" });

    fireEvent.change(screen.getByLabelText("Nombre"), {
      target: { value: "TikTok" },
    });
    fireEvent.change(screen.getByLabelText("Enlace"), {
      target: { value: created.url },
    });
    await user.selectOptions(screen.getByLabelText("Ícono"), "tiktok");
    await user.click(screen.getByRole("button", { name: "Agregar red" }));

    expect(mockedCreateSocialLink).toHaveBeenCalledWith({
      name: "TikTok",
      url: created.url,
      icon: "tiktok",
    });
    expect(await screen.findByRole("status")).toHaveTextContent(
      "Red social agregada correctamente.",
    );
    expect(await screen.findByRole("button", { name: "Editar TikTok" })).toBeInTheDocument();
  });

  it("muestra un mensaje claro cuando el ícono ya está en uso", async () => {
    const user = userEvent.setup();
    const { ApiError } = await import("@/lib/api");
    mockedCreateSocialLink.mockRejectedValue(new ApiError(409));

    render(<RedesManager />);
    await screen.findByRole("button", { name: "Editar YouTube" });

    fireEvent.change(screen.getByLabelText("Nombre"), {
      target: { value: "Instagram oficial" },
    });
    fireEvent.change(screen.getByLabelText("Enlace"), {
      target: { value: "https://www.instagram.com/otra/" },
    });
    await user.selectOptions(screen.getByLabelText("Ícono"), "instagram");
    await user.click(screen.getByRole("button", { name: "Agregar red" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Ya existe una red social con el ícono Instagram. Editá la existente o elegí otro ícono.",
    );
  });

  it("edita una red social existente", async () => {
    const user = userEvent.setup();
    const updated = { ...youtube, name: "Canal de YouTube" };
    mockedUpdateSocialLink.mockResolvedValue(updated);
    mockedGetSocialLinks
      .mockResolvedValueOnce([youtube, instagram])
      .mockResolvedValue([updated, instagram]);

    render(<RedesManager />);
    await screen.findByRole("button", { name: "Editar YouTube" });

    await user.click(screen.getByRole("button", { name: "Editar YouTube" }));

    expect(
      screen.getByRole("heading", { name: "Editar red social" }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Nombre")).toHaveValue("YouTube");
    expect(screen.getByLabelText("Enlace")).toHaveValue(youtube.url);
    expect(screen.getByLabelText("Ícono")).toHaveValue("youtube");

    fireEvent.change(screen.getByLabelText("Nombre"), {
      target: { value: "Canal de YouTube" },
    });
    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));

    expect(mockedUpdateSocialLink).toHaveBeenCalledWith("social-1", {
      name: "Canal de YouTube",
      url: youtube.url,
      icon: "youtube",
    });
    expect(await screen.findByRole("status")).toHaveTextContent(
      "Red social actualizada correctamente.",
    );
  });

  it("guarda el nuevo orden con las flechas", async () => {
    const user = userEvent.setup();
    mockedUpdateSocialLink.mockResolvedValue(youtube);

    render(<RedesManager />);
    await screen.findByRole("button", { name: "Editar YouTube" });

    await user.click(
      screen.getByRole("button", { name: "Mover YouTube a la derecha" }),
    );
    await user.click(screen.getByRole("button", { name: "Guardar orden" }));

    expect(mockedUpdateSocialLink).toHaveBeenCalledWith("social-1", {
      position: 2,
    });
    expect(mockedUpdateSocialLink).toHaveBeenCalledWith("social-2", {
      position: 1,
    });
    expect(await screen.findByRole("status")).toHaveTextContent(
      "Orden guardado correctamente.",
    );
  });

  it("elimina una red social después de confirmar", async () => {
    const user = userEvent.setup();
    mockedDeleteSocialLink.mockResolvedValue(undefined);
    mockedGetSocialLinks
      .mockResolvedValueOnce([youtube, instagram])
      .mockResolvedValue([instagram]);

    render(<RedesManager />);
    await screen.findByRole("button", { name: "Editar YouTube" });

    await user.click(screen.getByRole("button", { name: "Eliminar YouTube" }));

    expect(
      screen.getByText("¿Eliminar la red social “YouTube”?"),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Sí, eliminar" }));

    expect(mockedDeleteSocialLink).toHaveBeenCalledWith("social-1");
    expect(await screen.findByRole("status")).toHaveTextContent(
      "Red social eliminada correctamente.",
    );
    await waitFor(() => {
      expect(mockedGetSocialLinks).toHaveBeenCalledTimes(2);
    });
  });

  it("permite reintentar cuando falla la carga", async () => {
    mockedGetSocialLinks
      .mockRejectedValueOnce(new Error("network"))
      .mockResolvedValueOnce([youtube, instagram]);

    render(<RedesManager />);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "No pudimos cargar las redes sociales.",
    );

    fireEvent.click(screen.getByRole("button", { name: "Reintentar" }));

    expect(await screen.findByRole("button", { name: "Editar YouTube" })).toBeInTheDocument();
  });

  it("redirige al login cuando la sesión expiró", async () => {
    const { ApiError } = await import("@/lib/api");
    mockedGetSocialLinks.mockRejectedValue(new ApiError(401));

    render(<RedesManager />);

    await waitFor(() => {
      expect(router.replace).toHaveBeenCalledWith("/login");
    });
  });
});
