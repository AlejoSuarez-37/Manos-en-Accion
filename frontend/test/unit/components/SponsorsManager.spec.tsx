import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import SponsorsManager from "@/components/admin/SponsorsManager";
import { normalizeSponsorImage } from "@/lib/sponsor-normalizer";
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
const sponsorNormalizerApi = vi.hoisted(() => ({
  normalizeSponsorImage: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => router,
}));

vi.mock("@/lib/sponsors", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/sponsors")>();
  return { ...actual, ...sponsorsApi };
});

vi.mock("@/lib/sponsor-normalizer", async (importOriginal) => {
  const actual = await importOriginal<
    typeof import("@/lib/sponsor-normalizer")
  >();
  return { ...actual, ...sponsorNormalizerApi };
});

const mockedGetSponsors = vi.mocked(getSponsors);
const mockedCreateSponsor = vi.mocked(createSponsor);
const mockedUpdateSponsor = vi.mocked(updateSponsor);
const mockedDeleteSponsor = vi.mocked(deleteSponsor);
const mockedNormalizeSponsorImage = vi.mocked(normalizeSponsorImage);

const north: PublicSponsor = {
  id: "sponsor-1",
  name: "NORTE",
  websiteUrl: "https://example.com/norte",
  imageUrl: "/logo.jpg",
};

const puentes: PublicSponsor = {
  id: "sponsor-2",
  name: "Red Puentes",
  websiteUrl: null,
  imageUrl: "/logo.jpg",
};

function imageFile(name = "logo.png", type = "image/png"): File {
  return new File(["imagen"], name, { type });
}

function normalizedImageFile(name = "logo-normalizada.png"): File {
  return new File(["normalizada"], name, { type: "image/png" });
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
    mockedNormalizeSponsorImage.mockReset();
    mockedGetSponsors.mockResolvedValue([north, puentes]);
    mockedNormalizeSponsorImage.mockImplementation(async (file) =>
      normalizedImageFile(file.name.replace(/\.[^.]+$/, "") + ".png"),
    );
    Object.defineProperty(URL, "createObjectURL", {
      configurable: true,
      value: vi.fn(() => "blob:preview"),
    });
    Object.defineProperty(URL, "revokeObjectURL", {
      configurable: true,
      value: vi.fn(),
    });
  });

  it("carga las marcas", async () => {
    render(<SponsorsManager />);

    expect(await screen.findByText("NORTE")).toBeInTheDocument();
    expect(screen.getByText("Red Puentes")).toBeInTheDocument();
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
    expect(mockedNormalizeSponsorImage).not.toHaveBeenCalled();
  });

  it("muestra la especificación y una vista previa 2:1 fiel a la tarjeta", async () => {
    render(<SponsorsManager />);
    await screen.findByText("NORTE");

    expect(
      screen.getByText(
        /Dimensiones recomendadas: 1000×500 px \(2:1\)/,
      ),
    ).toBeInTheDocument();

    chooseImage(imageFile());
    const preview = await screen.findByRole("img", {
      name: "Vista previa del logo",
    });

    expect(preview).toHaveClass(
      "aspect-[2/1]",
      "w-64",
      "overflow-hidden",
      "rounded-xl",
      "border",
      "border-line",
      "bg-white",
      "bg-cover",
      "bg-center",
    );
  });

  it("muestra un error si no se puede normalizar la imagen", async () => {
    mockedNormalizeSponsorImage.mockRejectedValue(new Error("canvas"));
    render(<SponsorsManager />);
    await screen.findByText("NORTE");

    chooseImage(imageFile());

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "No pudimos procesar la imagen de la marca. Probá con otra imagen.",
    );
    expect(
      screen.queryByRole("img", { name: "Vista previa del logo" }),
    ).not.toBeInTheDocument();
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

  it("crea una marca con imagen normalizada y avisa el resultado", async () => {
    const user = userEvent.setup();
    const file = imageFile();
    const normalized = normalizedImageFile("marca-normalizada.png");
    mockedNormalizeSponsorImage.mockResolvedValue(normalized);
    mockedCreateSponsor.mockResolvedValue(puentes);

    render(<SponsorsManager />);
    await screen.findByText("NORTE");

    fireEvent.change(screen.getByLabelText("Nombre"), {
      target: { value: "Marca Nueva" },
    });
    fireEvent.change(screen.getByLabelText("Sitio web (opcional)"), {
      target: { value: "https://example.com/nueva" },
    });
    chooseImage(file);
    await screen.findByRole("img", { name: "Vista previa del logo" });
    expect(mockedNormalizeSponsorImage).toHaveBeenCalledWith(file);
    expect(screen.getByText("marca-normalizada.png")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Agregar marca" }));

    expect(mockedCreateSponsor).toHaveBeenCalledWith(
      {
        name: "Marca Nueva",
        websiteUrl: "https://example.com/nueva",
      },
      normalized,
    );
    expect(await screen.findByRole("status")).toHaveTextContent(
      "Marca agregada correctamente.",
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
