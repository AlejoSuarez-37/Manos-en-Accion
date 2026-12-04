import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import BannersManager from "@/components/admin/BannersManager";
import { ApiError } from "@/lib/api";
import {
  createBanner,
  deleteBanner,
  getBanners,
  updateBannerPosition,
  type PublicBanner,
} from "@/lib/banners";

const router = vi.hoisted(() => ({ replace: vi.fn() }));
const bannersApi = vi.hoisted(() => ({
  getBanners: vi.fn(),
  createBanner: vi.fn(),
  updateBannerPosition: vi.fn(),
  deleteBanner: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => router,
}));

vi.mock("@/lib/banners", () => bannersApi);

const mockedGetBanners = vi.mocked(getBanners);
const mockedCreateBanner = vi.mocked(createBanner);
const mockedUpdatePosition = vi.mocked(updateBannerPosition);
const mockedDeleteBanner = vi.mocked(deleteBanner);

const banners: PublicBanner[] = [
  { id: "banner-1", position: 1, imageUrl: "/banner-1.jpg" },
  { id: "banner-2", position: 2, imageUrl: "/banner-2.jpg" },
];

function imageFile(
  name = "banner.png",
  type = "image/png",
  size?: number,
): File {
  const file = new File(["imagen"], name, { type });

  if (size !== undefined) {
    Object.defineProperty(file, "size", { value: size });
  }

  return file;
}

async function chooseFile(file: File) {
  const input = screen.getByLabelText("Archivo de imagen");
  fireEvent.change(input, { target: { files: [file] } });
}

describe("BannersManager", () => {
  beforeEach(() => {
    router.replace.mockReset();
    mockedGetBanners.mockReset();
    mockedCreateBanner.mockReset();
    mockedUpdatePosition.mockReset();
    mockedDeleteBanner.mockReset();
    mockedGetBanners.mockResolvedValue(banners);
    Object.defineProperty(URL, "createObjectURL", {
      configurable: true,
      value: vi.fn(() => "blob:preview"),
    });
    Object.defineProperty(URL, "revokeObjectURL", {
      configurable: true,
      value: vi.fn(),
    });
  });

  it("carga y muestra los banners existentes", async () => {
    render(<BannersManager />);

    expect(
      await screen.findByRole("button", { name: "Seleccionar banner 1" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Seleccionar banner 2" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Posición 1")).toBeInTheDocument();
    expect(screen.getByText("Posición 2")).toBeInTheDocument();
  });

  it("muestra el estado vacío cuando no hay banners", async () => {
    mockedGetBanners.mockResolvedValue([]);

    render(<BannersManager />);

    expect(
      await screen.findByText("Todavía no hay banners cargados."),
    ).toBeInTheDocument();
  });

  it("permite reintentar cuando falla la carga inicial", async () => {
    mockedGetBanners
      .mockRejectedValueOnce(new Error("network"))
      .mockResolvedValueOnce(banners);

    render(<BannersManager />);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "No pudimos cargar los banners.",
    );

    fireEvent.click(screen.getByRole("button", { name: "Reintentar" }));

    expect(
      await screen.findByRole("button", { name: "Seleccionar banner 1" }),
    ).toBeInTheDocument();
  });

  it("sube un banner y lo agrega al final del listado", async () => {
    const file = imageFile();
    const created = {
      id: "banner-3",
      position: 3,
      imageUrl: "/banner-3.jpg",
    };
    mockedCreateBanner.mockResolvedValue(created);
    const user = userEvent.setup();

    render(<BannersManager />);
    await screen.findByRole("button", { name: "Seleccionar banner 1" });

    await chooseFile(file);
    expect(
      screen.getByRole("img", { name: "Vista previa del banner seleccionado" }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Cargar banner" }));

    await waitFor(() => {
      expect(mockedCreateBanner).toHaveBeenCalledWith(file);
    });
    expect(
      await screen.findByRole("button", { name: "Seleccionar banner 3" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(
      "Banner cargado correctamente.",
    );
  });

  it("rechaza archivos con formato o tamaño inválido", async () => {
    render(<BannersManager />);
    await screen.findByRole("button", { name: "Seleccionar banner 1" });

    await chooseFile(imageFile("banner.gif", "image/gif"));
    expect(screen.getByRole("alert")).toHaveTextContent(
      "El banner debe ser JPG, PNG o WebP.",
    );

    await chooseFile(imageFile("banner.png", "image/png", 5 * 1024 * 1024 + 1));
    expect(screen.getByRole("alert")).toHaveTextContent(
      "La imagen no puede superar los 5 MiB.",
    );
    expect(mockedCreateBanner).not.toHaveBeenCalled();
  });

  it("reordena con las flechas y guarda solo las posiciones modificadas", async () => {
    mockedUpdatePosition.mockImplementation((id, position) =>
      Promise.resolve({
        id,
        position,
        imageUrl: `/${id}.jpg`,
      }),
    );
    const user = userEvent.setup();

    render(<BannersManager />);
    await screen.findByRole("button", { name: "Seleccionar banner 1" });

    await user.click(
      screen.getByRole("button", { name: "Mover banner 1 a la derecha" }),
    );

    expect(screen.getByText("Posición 1")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Guardar orden" }),
    ).toBeEnabled();

    await user.click(screen.getByRole("button", { name: "Guardar orden" }));

    await waitFor(() => {
      expect(mockedUpdatePosition).toHaveBeenNthCalledWith(1, "banner-2", 1);
      expect(mockedUpdatePosition).toHaveBeenNthCalledWith(2, "banner-1", 2);
    });
    expect(screen.getByRole("status")).toHaveTextContent(
      "Orden guardado correctamente.",
    );
    expect(
      screen.getByRole("button", { name: "Guardar orden" }),
    ).toBeDisabled();
  });

  it("elimina el banner seleccionado después de confirmar", async () => {
    mockedDeleteBanner.mockResolvedValue(undefined);
    mockedGetBanners
      .mockResolvedValueOnce(banners)
      .mockResolvedValueOnce([banners[1]]);
    const user = userEvent.setup();

    render(<BannersManager />);

    await user.click(
      await screen.findByRole("button", { name: "Seleccionar banner 1" }),
    );
    await user.click(
      screen.getByRole("button", { name: "Eliminar seleccionado" }),
    );

    expect(screen.getByRole("alert")).toHaveTextContent(
      "¿Eliminar este banner? La imagen también se borrará.",
    );

    await user.click(screen.getByRole("button", { name: "Sí, eliminar" }));

    await waitFor(() => {
      expect(mockedDeleteBanner).toHaveBeenCalledWith("banner-1");
    });
    await waitFor(() => {
      expect(
        screen.queryByRole("button", { name: "Seleccionar banner 2" }),
      ).not.toBeInTheDocument();
    });
    expect(
      screen.getByRole("button", { name: "Seleccionar banner 1" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(
      "Banner eliminado correctamente.",
    );
  });

  it("redirige al login si la sesión expira al cargar", async () => {
    mockedCreateBanner.mockRejectedValue(new ApiError(401));
    const user = userEvent.setup();

    render(<BannersManager />);
    await screen.findByRole("button", { name: "Seleccionar banner 1" });

    await chooseFile(imageFile());
    await user.click(screen.getByRole("button", { name: "Cargar banner" }));

    await waitFor(() => {
      expect(router.replace).toHaveBeenCalledWith("/login");
    });
  });
});
