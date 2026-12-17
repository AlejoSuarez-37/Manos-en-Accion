import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import SiteLogo from "@/components/SiteLogo";
import { getSiteLogo } from "@/lib/site-logo";

const siteLogoApi = vi.hoisted(() => ({ getSiteLogo: vi.fn() }));

vi.mock("@/lib/site-logo", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/site-logo")>();
  return { ...actual, ...siteLogoApi };
});

const mockedGetSiteLogo = vi.mocked(getSiteLogo);

describe("SiteLogo", () => {
  beforeEach(() => {
    mockedGetSiteLogo.mockReset();
    mockedGetSiteLogo.mockResolvedValue({
      imageUrl: null,
      updatedAt: null,
    });
  });

  it("muestra el logo predeterminado cuando no hay uno personalizado", async () => {
    render(<SiteLogo alt="Manos en Acción" width={100} height={100} />);

    const image = screen.getByAltText("Manos en Acción");
    expect(image).toHaveAttribute("src", "/logo.jpg");
    await waitFor(() => {
      expect(mockedGetSiteLogo).toHaveBeenCalledTimes(1);
    });
    expect(image).toHaveAttribute("src", "/logo.jpg");
  });

  it("reemplaza el logo por el personalizado cuando la API lo devuelve", async () => {
    mockedGetSiteLogo.mockResolvedValue({
      imageUrl: "https://cdn.test/site-logo/logo.png",
      updatedAt: "2026-01-15T12:00:00.000Z",
    });

    render(<SiteLogo alt="Manos en Acción" width={100} height={100} />);

    await waitFor(() => {
      expect(screen.getByAltText("Manos en Acción")).toHaveAttribute(
        "src",
        "https://cdn.test/site-logo/logo.png",
      );
    });
  });

  it("mantiene el logo predeterminado si falla la carga", async () => {
    mockedGetSiteLogo.mockRejectedValue(new Error("network"));

    render(<SiteLogo alt="Manos en Acción" width={100} height={100} />);

    await waitFor(() => {
      expect(mockedGetSiteLogo).toHaveBeenCalledTimes(1);
    });
    expect(screen.getByAltText("Manos en Acción")).toHaveAttribute(
      "src",
      "/logo.jpg",
    );
  });

  it("vuelve al logo predeterminado si la imagen personalizada no carga", async () => {
    mockedGetSiteLogo.mockResolvedValue({
      imageUrl: "https://cdn.test/site-logo/roto.png",
      updatedAt: "2026-01-15T12:00:00.000Z",
    });

    render(<SiteLogo alt="Manos en Acción" width={100} height={100} />);

    const image = screen.getByAltText("Manos en Acción");
    await waitFor(() => {
      expect(image).toHaveAttribute(
        "src",
        "https://cdn.test/site-logo/roto.png",
      );
    });

    fireEvent.error(image);

    expect(image).toHaveAttribute("src", "/logo.jpg");
  });
});
