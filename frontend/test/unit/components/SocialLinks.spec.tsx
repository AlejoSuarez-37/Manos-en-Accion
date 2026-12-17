import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import SocialLinks from "@/components/SocialLinks";
import { getSocialLinks, type PublicSocialLink } from "@/lib/social-links";

const socialLinksApi = vi.hoisted(() => ({ getSocialLinks: vi.fn() }));

vi.mock("@/lib/social-links", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/social-links")>();
  return { ...actual, ...socialLinksApi };
});

const mockedGetSocialLinks = vi.mocked(getSocialLinks);

const links: PublicSocialLink[] = [
  {
    id: "social-1",
    position: 1,
    name: "YouTube",
    url: "https://www.youtube.com/user/MANOSENACCIONARG",
    icon: "youtube",
  },
  {
    id: "social-2",
    position: 2,
    name: "Instagram",
    url: "https://www.instagram.com/manosenaccion/",
    icon: "instagram",
  },
];

describe("SocialLinks", () => {
  beforeEach(() => {
    mockedGetSocialLinks.mockReset();
  });

  it("muestra las redes como enlaces externos con ícono y etiqueta", async () => {
    mockedGetSocialLinks.mockResolvedValue(links);
    render(<SocialLinks />);

    const youtube = await screen.findByRole("link", { name: "YouTube" });
    expect(youtube).toHaveAttribute("href", links[0].url);
    expect(youtube).toHaveAttribute("target", "_blank");
    expect(youtube).toHaveAttribute("rel", "noopener noreferrer");
    expect(youtube.querySelector('[data-icon="youtube"]')).toBeInTheDocument();
    expect(screen.getByText("Seguinos")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Instagram" }),
    ).toHaveAttribute("href", links[1].url);
  });

  it("no renderiza nada cuando no hay redes", async () => {
    mockedGetSocialLinks.mockResolvedValue([]);
    const { container } = render(<SocialLinks />);

    await waitFor(() => {
      expect(mockedGetSocialLinks).toHaveBeenCalledTimes(1);
    });
    expect(container).toBeEmptyDOMElement();
  });

  it("no renderiza nada si falla la carga", async () => {
    mockedGetSocialLinks.mockRejectedValue(new Error("falló"));
    const { container } = render(<SocialLinks />);

    await waitFor(() => {
      expect(mockedGetSocialLinks).toHaveBeenCalledTimes(1);
    });
    expect(container).toBeEmptyDOMElement();
  });
});
