import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import SponsorsManager from "@/components/admin/SponsorsManager";
import {
  createSponsor,
  deleteSponsor,
  getSponsors,
  updateSponsor,
  type PublicSponsor,
} from "@/lib/sponsors";

const router = vi.hoisted(() => ({ replace: vi.fn() }));
const sponsorsApi = vi.hoisted(() => ({
  getSponsors: vi.fn(),
  createSponsor: vi.fn(),
  updateSponsor: vi.fn(),
  deleteSponsor: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => router,
}));

vi.mock("@/lib/sponsors", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/sponsors")>();
  return { ...actual, ...sponsorsApi };
});

const mockedGetSponsors = vi.mocked(getSponsors);
const mockedCreateSponsor = vi.mocked(createSponsor);
const mockedUpdateSponsor = vi.mocked(updateSponsor);
const mockedDeleteSponsor = vi.mocked(deleteSponsor);

const north: PublicSponsor = {
  id: "sponsor-1",
  name: "NORTE",
  category: "corporate_support",
  websiteUrl: "https://example.com/norte",
  imageUrl: "/logo.jpg",
};

const puentes: PublicSponsor = {
  id: "sponsor-2",
  name: "Red Puentes",
  category: "friend_organizations",
  websiteUrl: null,
  imageUrl: "/logo.jpg",
};

function imageFile(name = "logo.png", type = "image/png"): File {
  return new File(["imagen"], name, { type });
}

function chooseImage(file: File) {
  fireEvent.change(screen.getByLabelText("Logo de la marca"), {
    target: { files: [file] },
  });
}

describe("SponsorsManager", () => {
  beforeEach(() => {
    router.replace.mockReset();
    mockedGetSponsors.mockReset();
    mockedCreateSponsor.mockReset();
    mockedUpdateSponsor.mockReset();
    mockedDeleteSponsor.mockReset();
    mockedGetSponsors.mockResolvedValue([north, puentes]);
    Object.defineProperty(URL, "createObjectURL", {
      configurable: true,
      value: vi.fn(() => "blob:preview"),
    });
    Object.defineProperty(URL, "revokeObjectURL", {
      configurable: true,
      value: vi.fn(),
    });
  });

  it("carga y agrupa las marcas por categoría", async () => {
    render(<SponsorsManager />);

    expect(await screen.findByText("NORTE")).toBeInTheDocument();
    expect(screen.getByText("Red Puentes")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Apoyo Corporativo" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "ONGs y Organismos Amigos" }),
    ).toBeInTheDocument();
    expect(mockedGetSponsors).toHaveBeenCalledTimes(1);
  });

  it("valida el nombre y el logo antes de crear", async () => {
    const user = userEvent.setup();
    render(<SponsorsManager />);
    await screen.findByText("NORTE");

    await user.click(screen.getByRole("button", { name: "Agregar marca" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "El nombre es obligatorio.",
    );

    fireEvent.change(screen.getByLabelText("Nombre"), {
      target: { value: "Marca Nueva" },
    });
    await user.click(screen.getByRole("button", { name: "Agregar marca" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "El logo de la marca es obligatorio.",
    );
    expect(mockedCreateSponsor).not.toHaveBeenCalled();
  });

  it("rechaza imágenes con formato inválido", async () => {
    render(<SponsorsManager />);
    await screen.findByText("NORTE");

    chooseImage(imageFile("logo.gif", "image/gif"));

    expect(screen.getByRole("alert")).toHaveTextContent(
      "El logo debe ser JPG, PNG o WebP.",
    );
  });

  it("rechaza sitios web que no empiezan con http o https", async () => {
    const user = userEvent.setup();
    render(<SponsorsManager />);
    await screen.findByText("NORTE");

    fireEvent.change(screen.getByLabelText("Nombre"), {
      target: { value: "Marca Nueva" },
    });
    fireEvent.change(screen.getByLabelText("Sitio web (opcional)"), {
      target: { value: "marca.org" },
    });
    chooseImage(imageFile());

    await user.click(screen.getByRole("button", { name: "Agregar marca" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Ingresá una URL válida que empiece con http o https.",
    );
    expect(mockedCreateSponsor).not.toHaveBeenCalled();
  });

  it("crea una marca con imagen y avisa el resultado", async () => {
    const user = userEvent.setup();
    const file = imageFile();
    mockedCreateSponsor.mockResolvedValue(puentes);

    render(<SponsorsManager />);
    await screen.findByText("NORTE");

    fireEvent.change(screen.getByLabelText("Nombre"), {
      target: { value: "Marca Nueva" },
    });
    await user.selectOptions(
      screen.getByLabelText("Categoría"),
      "friend_organizations",
    );
    fireEvent.change(screen.getByLabelText("Sitio web (opcional)"), {
      target: { value: "https://example.com/nueva" },
    });
    chooseImage(file);

    await user.click(screen.getByRole("button", { name: "Agregar marca" }));

    expect(mockedCreateSponsor).toHaveBeenCalledWith(
      {
        name: "Marca Nueva",
        category: "friend_organizations",
        websiteUrl: "https://example.com/nueva",
      },
      file,
    );
    expect(await screen.findByRole("status")).toHaveTextContent(
      "Marca agregada correctamente.",
    );
    expect(screen.getByLabelText("Categoría")).toHaveValue(
      "friend_organizations",
    );
  });

  it("edita la marca seleccionada conservando el logo actual", async () => {
    const user = userEvent.setup();
    mockedUpdateSponsor.mockResolvedValue({ ...north, name: "NORTE Renovado" });

    render(<SponsorsManager />);
    await screen.findByText("NORTE");

    await user.click(
      screen.getByRole("button", { name: "Seleccionar marca NORTE" }),
    );
    await user.click(
      screen.getByRole("button", { name: "Editar seleccionado" }),
    );

    expect(
      screen.getByRole("heading", { name: "Editar marca" }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Nombre")).toHaveValue("NORTE");

    fireEvent.change(screen.getByLabelText("Nombre"), {
      target: { value: "NORTE Renovado" },
    });

    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));

    expect(mockedUpdateSponsor).toHaveBeenCalledWith(
      "sponsor-1",
      {
        name: "NORTE Renovado",
        category: "corporate_support",
        websiteUrl: "https://example.com/norte",
      },
      null,
    );
    expect(await screen.findByRole("status")).toHaveTextContent(
      "Marca actualizada correctamente.",
    );
  });

  it("elimina la marca seleccionada después de confirmar", async () => {
    const user = userEvent.setup();
    mockedDeleteSponsor.mockResolvedValue(undefined);

    render(<SponsorsManager />);
    await screen.findByText("NORTE");

    await user.click(
      screen.getByRole("button", { name: "Seleccionar marca NORTE" }),
    );
    await user.click(
      screen.getByRole("button", { name: "Eliminar seleccionado" }),
    );

    expect(screen.getByText(/¿Eliminar NORTE\?/)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Sí, eliminar" }));

    expect(mockedDeleteSponsor).toHaveBeenCalledWith("sponsor-1");
    expect(await screen.findByRole("status")).toHaveTextContent(
      "Marca eliminada correctamente.",
    );
    await waitFor(() => {
      expect(mockedGetSponsors).toHaveBeenCalledTimes(2);
    });
  });

  it("permite reintentar cuando falla la carga", async () => {
    mockedGetSponsors
      .mockRejectedValueOnce(new Error("network"))
      .mockResolvedValueOnce([north, puentes]);

    render(<SponsorsManager />);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "No pudimos cargar las marcas.",
    );

    fireEvent.click(screen.getByRole("button", { name: "Reintentar" }));

    expect(await screen.findByText("NORTE")).toBeInTheDocument();
  });

  it("redirige al login cuando la sesión expiró", async () => {
    const { ApiError } = await import("@/lib/api");
    mockedGetSponsors.mockRejectedValue(new ApiError(401));

    render(<SponsorsManager />);

    await waitFor(() => {
      expect(router.replace).toHaveBeenCalledWith("/login");
    });
  });
});
