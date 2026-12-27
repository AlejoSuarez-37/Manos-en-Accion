import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import SiteFooter from "@/components/SiteFooter";
import { getSiteLogo } from "@/lib/site-logo";
import { getSocialLinks } from "@/lib/social-links";

const siteLogoApi = vi.hoisted(() => ({ getSiteLogo: vi.fn() }));
const socialLinksApi = vi.hoisted(() => ({ getSocialLinks: vi.fn() }));

vi.mock("@/lib/site-logo", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/site-logo")>();
  return { ...actual, ...siteLogoApi };
});

vi.mock("@/lib/social-links", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/social-links")>();
  return { ...actual, ...socialLinksApi };
});

const mockedGetSiteLogo = vi.mocked(getSiteLogo);
const mockedGetSocialLinks = vi.mocked(getSocialLinks);

describe("SiteFooter", () => {
  beforeEach(() => {
    mockedGetSiteLogo.mockReset();
    mockedGetSocialLinks.mockReset();
    mockedGetSiteLogo.mockResolvedValue({
      imageUrl: null,
      updatedAt: null,
    });
    mockedGetSocialLinks.mockResolvedValue([
      {
        id: "social-1",
        position: 1,
        name: "YouTube",
        url: "https://www.youtube.com/user/MANOSENACCIONARG",
        icon: "youtube",
      },
    ]);
  });

  it("muestra el logo, los datos de contacto y las redes sociales", async () => {
    render(<SiteFooter />);

    expect(
      await screen.findByRole("link", { name: "YouTube" }),
    ).toHaveAttribute(
      "href",
      "https://www.youtube.com/user/MANOSENACCIONARG",
    );
    expect(screen.getByText("Seguinos")).toBeInTheDocument();

    const logo = screen.getByAltText("Manos en Acción");
    expect(logo).toHaveAttribute("src", "/logo.jpg");
    expect(logo).toHaveClass("bg-white", "rounded-xl");
    expect(
      screen.getByText("info@manosenaccionargentina.org"),
    ).toBeInTheDocument();
    expect(screen.getByText("0800-888-1374")).toBeInTheDocument();
    expect(
      screen.getByText(
        "© Manos en Acción. Todos los derechos reservados.",
      ),
    ).toBeInTheDocument();
  });
});
