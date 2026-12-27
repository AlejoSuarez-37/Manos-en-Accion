import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import SiteLogoManager from "@/components/admin/SiteLogoManager";
import { ApiError } from "@/lib/api";
import { normalizeLogoImage } from "@/lib/logo-normalizer";
import {
  createSiteLogo,
  deleteSiteLogo,
  getSiteLogo,
  updateSiteLogo,
  type PublicSiteLogo,
} from "@/lib/site-logo";

const router = vi.hoisted(() => ({ replace: vi.fn() }));
const siteLogoApi = vi.hoisted(() => ({
  getSiteLogo: vi.fn(),
  createSiteLogo: vi.fn(),
  updateSiteLogo: vi.fn(),
  deleteSiteLogo: vi.fn(),
}));
const logoNormalizerApi = vi.hoisted(() => ({
  normalizeLogoImage: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => router,
}));

vi.mock("@/lib/site-logo", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/site-logo")>();
  return { ...actual, ...siteLogoApi };
});

vi.mock("@/lib/logo-normalizer", async (importOriginal) => {
  const actual = await importOriginal<
    typeof import("@/lib/logo-normalizer")
  >();
  return { ...actual, ...logoNormalizerApi };
});

const mockedGetSiteLogo = vi.mocked(getSiteLogo);
const mockedCreateSiteLogo = vi.mocked(createSiteLogo);
const mockedUpdateSiteLogo = vi.mocked(updateSiteLogo);
const mockedDeleteSiteLogo = vi.mocked(deleteSiteLogo);
const mockedNormalizeLogoImage = vi.mocked(normalizeLogoImage);

const emptyLogo: PublicSiteLogo = {
  imageUrl: null,
  updatedAt: null,
};

const existingLogo: PublicSiteLogo = {
  imageUrl: "https://cdn.test/site-logo/actual.png",
  updatedAt: "2026-01-15T12:00:00.000Z",
};

function pngHeader(width: number, height: number): Uint8Array<ArrayBuffer> {
  const bytes = new Uint8Array(24);
  bytes.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0);
  bytes.set([0, 0, 0, 13], 8);
  bytes.set([0x49, 0x48, 0x44, 0x52], 12);
  const view = new DataView(bytes.buffer);
  view.setUint32(16, width);
  view.setUint32(20, height);
  return bytes;
}

function imageFile(
  name = "logo.png",
  type = "image/png",
  size?: number,
  dimensions = { width: 1000, height: 1000 },
): File {
  const file = new File(
    [pngHeader(dimensions.width, dimensions.height)],
    name,
    { type },
  );

  if (size !== undefined) {
    Object.defineProperty(file, "size", { value: size });
  }

  return file;
}

function normalizedLogoFile(name = "logo.png"): File {
  return new File([pngHeader(1000, 1000)], name, { type: "image/png" });
}

async function chooseFile(file: File) {
  fireEvent.change(screen.getByLabelText("Archivo de imagen"), {
    target: { files: [file] },
  });
}

describe("SiteLogoManager", () => {
  beforeEach(() => {
    router.replace.mockReset();
    mockedGetSiteLogo.mockReset();
    mockedCreateSiteLogo.mockReset();
    mockedUpdateSiteLogo.mockReset();
    mockedDeleteSiteLogo.mockReset();
    mockedNormalizeLogoImage.mockReset();
    mockedGetSiteLogo.mockResolvedValue(emptyLogo);
    mockedNormalizeLogoImage.mockImplementation(async (file) =>
      normalizedLogoFile(file.name.replace(/\.[^.]+$/, "") + ".png"),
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

  it("muestra el logo predeterminado cuando no hay un logo personalizado", async () => {
    render(<SiteLogoManager />);

    expect(
      await screen.findByRole("heading", { level: 1, name: "Logo del sitio" }),
    ).toBeInTheDocument();
    expect(
      await screen.findByRole("heading", { name: "Logo predeterminado" }),
    ).toBeInTheDocument();
    const currentPreview = screen.getByRole("img", {
      name: "Vista previa del logo actual",
    });
    expect(currentPreview).toBeInTheDocument();
    expect(
      currentPreview.querySelector(".bg-brand-blue .bg-white.rounded-xl"),
    ).toHaveClass("h-14", "w-14", "rounded-xl", "bg-white");
    expect(
      screen.getByRole("button", { name: "Cargar logo" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Eliminar logo" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByText(
        /Dimensiones recomendadas: 1000×1000 px \(1:1\); mínimo 512×512 px/,
      ),
    ).toBeInTheDocument();
    expect(mockedGetSiteLogo).toHaveBeenCalledTimes(1);
  });

  it("muestra el logo actual y ofrece reemplazarlo o eliminarlo", async () => {
    mockedGetSiteLogo.mockResolvedValue(existingLogo);

    render(<SiteLogoManager />);

    expect(
      await screen.findByRole("heading", { name: "Logo actual" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Guardar nuevo logo" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Eliminar logo" }),
    ).toBeInTheDocument();
  });

  it("exige seleccionar una imagen antes de guardar", async () => {
    const user = userEvent.setup();
    render(<SiteLogoManager />);
    await screen.findByRole("heading", { name: "Logo predeterminado" });

    await user.click(screen.getByRole("button", { name: "Cargar logo" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Seleccioná una imagen para el logo.",
    );
    expect(mockedCreateSiteLogo).not.toHaveBeenCalled();
  });

  it("rechaza archivos con formato o tamaño inválido", async () => {
    render(<SiteLogoManager />);
    await screen.findByRole("heading", { name: "Logo predeterminado" });

    await chooseFile(imageFile("logo.gif", "image/gif"));
    expect(screen.getByRole("alert")).toHaveTextContent(
      "El logo debe ser JPG, PNG o WebP.",
    );

    await chooseFile(imageFile("logo.png", "image/png", 5 * 1024 * 1024 + 1));
    expect(screen.getByRole("alert")).toHaveTextContent(
      "La imagen no puede superar los 5 MiB.",
    );
    expect(
      screen.queryByRole("img", { name: "Vista previa del nuevo logo" }),
    ).not.toBeInTheDocument();
    expect(mockedNormalizeLogoImage).not.toHaveBeenCalled();
    expect(mockedCreateSiteLogo).not.toHaveBeenCalled();
  });

  it("rechaza un logo que no sea cuadrado", async () => {
    render(<SiteLogoManager />);
    await screen.findByRole("heading", { name: "Logo predeterminado" });

    await chooseFile(
      imageFile("logo.png", "image/png", undefined, {
        width: 1000,
        height: 800,
      }),
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "El logo debe ser cuadrado (1:1).",
    );
    expect(
      screen.queryByRole("img", { name: "Vista previa del nuevo logo" }),
    ).not.toBeInTheDocument();
    expect(mockedNormalizeLogoImage).not.toHaveBeenCalled();
    expect(mockedCreateSiteLogo).not.toHaveBeenCalled();
  });

  it("rechaza un logo menor a 512×512 px", async () => {
    render(<SiteLogoManager />);
    await screen.findByRole("heading", { name: "Logo predeterminado" });

    await chooseFile(
      imageFile("logo.png", "image/png", undefined, {
        width: 400,
        height: 400,
      }),
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "El logo debe medir al menos 512×512 px.",
    );
    expect(
      screen.queryByRole("img", { name: "Vista previa del nuevo logo" }),
    ).not.toBeInTheDocument();
    expect(mockedNormalizeLogoImage).not.toHaveBeenCalled();
    expect(mockedCreateSiteLogo).not.toHaveBeenCalled();
  });

  it("carga el logo normalizado cuando no existe y muestra la vista previa", async () => {
    const file = imageFile();
    const normalized = normalizedLogoFile("logo-normalizado.png");
    mockedNormalizeLogoImage.mockResolvedValue(normalized);
    const saved: PublicSiteLogo = {
      imageUrl: "https://cdn.test/site-logo/nuevo.png",
      updatedAt: "2026-02-01T12:00:00.000Z",
    };
    mockedCreateSiteLogo.mockResolvedValue(saved);
    const user = userEvent.setup();

    render(<SiteLogoManager />);
    await screen.findByRole("heading", { name: "Logo predeterminado" });

    await chooseFile(file);
    expect(
      await screen.findByRole("img", { name: "Vista previa del nuevo logo" }),
    ).toBeInTheDocument();
    expect(mockedNormalizeLogoImage).toHaveBeenCalledWith(file);
    expect(screen.getByText("logo-normalizado.png")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Cargar logo" }));

    await waitFor(() => {
      expect(mockedCreateSiteLogo).toHaveBeenCalledWith(normalized);
    });
    expect(
      await screen.findByRole("heading", { name: "Logo actual" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(
      "Logo cargado correctamente.",
    );
    expect(
      screen.queryByRole("img", { name: "Vista previa del nuevo logo" }),
    ).not.toBeInTheDocument();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:preview");
  });

  it("reemplaza el logo existente con la imagen normalizada", async () => {
    const file = imageFile("nuevo.png");
    const normalized = normalizedLogoFile("nuevo-normalizado.png");
    mockedNormalizeLogoImage.mockResolvedValue(normalized);
    const saved: PublicSiteLogo = {
      imageUrl: "https://cdn.test/site-logo/reemplazo.png",
      updatedAt: "2026-02-01T12:00:00.000Z",
    };
    mockedGetSiteLogo.mockResolvedValue(existingLogo);
    mockedUpdateSiteLogo.mockResolvedValue(saved);
    const user = userEvent.setup();

    render(<SiteLogoManager />);
    await screen.findByRole("heading", { name: "Logo actual" });

    await chooseFile(file);
    await screen.findByRole("img", {
      name: "Vista previa del nuevo logo",
    });
    expect(mockedNormalizeLogoImage).toHaveBeenCalledWith(file);
    expect(screen.getByText("nuevo-normalizado.png")).toBeInTheDocument();
    await user.click(
      screen.getByRole("button", { name: "Guardar nuevo logo" }),
    );

    await waitFor(() => {
      expect(mockedUpdateSiteLogo).toHaveBeenCalledWith(normalized);
    });
    expect(mockedCreateSiteLogo).not.toHaveBeenCalled();
    expect(screen.getByRole("status")).toHaveTextContent(
      "Logo actualizado correctamente.",
    );
  });

  it("muestra un error si no se puede normalizar la imagen", async () => {
    mockedNormalizeLogoImage.mockRejectedValue(new Error("canvas"));
    render(<SiteLogoManager />);
    await screen.findByRole("heading", { name: "Logo predeterminado" });

    await chooseFile(imageFile());

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "No pudimos procesar la imagen del logo. Probá con otra imagen.",
    );
    expect(
      screen.queryByRole("img", { name: "Vista previa del nuevo logo" }),
    ).not.toBeInTheDocument();
    expect(mockedCreateSiteLogo).not.toHaveBeenCalled();
  });

  it("elimina el logo después de confirmar y restaura el predeterminado", async () => {
    mockedGetSiteLogo.mockResolvedValue(existingLogo);
    mockedDeleteSiteLogo.mockResolvedValue(undefined);
    const user = userEvent.setup();

    render(<SiteLogoManager />);
    await screen.findByRole("heading", { name: "Logo actual" });

    await user.click(screen.getByRole("button", { name: "Eliminar logo" }));
    expect(screen.getByRole("alert")).toHaveTextContent(
      "¿Eliminar el logo personalizado? Se restaurará el logo predeterminado.",
    );

    await user.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(mockedDeleteSiteLogo).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Eliminar logo" }));
    await user.click(screen.getByRole("button", { name: "Sí, eliminar" }));

    await waitFor(() => {
      expect(mockedDeleteSiteLogo).toHaveBeenCalledTimes(1);
    });
    expect(
      await screen.findByRole("heading", { name: "Logo predeterminado" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(
      "Logo eliminado correctamente. Se restauró el logo predeterminado.",
    );
    expect(
      screen.queryByRole("button", { name: "Eliminar logo" }),
    ).not.toBeInTheDocument();
  });

  it("conserva el logo actual si falla la eliminación", async () => {
    mockedGetSiteLogo.mockResolvedValue(existingLogo);
    mockedDeleteSiteLogo.mockRejectedValue(new Error("falló"));
    const user = userEvent.setup();

    render(<SiteLogoManager />);
    await screen.findByRole("heading", { name: "Logo actual" });

    await user.click(screen.getByRole("button", { name: "Eliminar logo" }));
    await user.click(screen.getByRole("button", { name: "Sí, eliminar" }));

    expect(
      await screen.findByText("No pudimos eliminar el logo. Intentá de nuevo."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Logo actual" }),
    ).toBeInTheDocument();
  });

  it("informa el conflicto si el logo ya fue cargado", async () => {
    mockedCreateSiteLogo.mockRejectedValue(new ApiError(409));
    const user = userEvent.setup();

    render(<SiteLogoManager />);
    await screen.findByRole("heading", { name: "Logo predeterminado" });

    await chooseFile(imageFile());
    await screen.findByRole("img", {
      name: "Vista previa del nuevo logo",
    });
    await user.click(screen.getByRole("button", { name: "Cargar logo" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "El logo ya estaba cargado. Recargá la página.",
    );
  });

  it("reintenta la carga cuando falla inicialmente", async () => {
    mockedGetSiteLogo
      .mockRejectedValueOnce(new Error("network"))
      .mockResolvedValueOnce(existingLogo);
    const user = userEvent.setup();

    render(<SiteLogoManager />);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "No pudimos cargar el logo del sitio.",
    );

    await user.click(screen.getByRole("button", { name: "Reintentar" }));

    expect(
      await screen.findByRole("heading", { name: "Logo actual" }),
    ).toBeInTheDocument();
  });

  it("redirige al login si la sesión expira al cargar", async () => {
    mockedGetSiteLogo.mockRejectedValue(new ApiError(401));

    render(<SiteLogoManager />);

    await waitFor(() => {
      expect(router.replace).toHaveBeenCalledWith("/login");
    });
  });

  it("redirige al login si la sesión expira al guardar", async () => {
    mockedCreateSiteLogo.mockRejectedValue(new ApiError(401));
    const user = userEvent.setup();

    render(<SiteLogoManager />);
    await screen.findByRole("heading", { name: "Logo predeterminado" });

    await chooseFile(imageFile());
    await screen.findByRole("img", {
      name: "Vista previa del nuevo logo",
    });
    await user.click(screen.getByRole("button", { name: "Cargar logo" }));

    await waitFor(() => {
      expect(router.replace).toHaveBeenCalledWith("/login");
    });
  });
});
