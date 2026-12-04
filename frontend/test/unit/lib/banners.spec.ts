import { describe, expect, it, vi } from "vitest";
import {
  createBanner,
  deleteBanner,
  getBanners,
  updateBannerPosition,
  type PublicBanner,
} from "@/lib/banners";

const banner: PublicBanner = {
  id: "banner-1",
  position: 1,
  imageUrl: "/logo.jpg",
};

function jsonResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: vi.fn().mockResolvedValue(body),
  } as unknown as Response;
}

describe("banners", () => {
  it("consulta el listado de banners", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse([banner]));
    vi.stubGlobal("fetch", fetchMock);

    await expect(getBanners()).resolves.toEqual([banner]);

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];

    expect(url).toMatch(/\/banners$/);
    expect(init.method).toBeUndefined();
  });

  it("crea un banner enviando la imagen como FormData", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(banner, 201));
    vi.stubGlobal("fetch", fetchMock);
    const file = new File(["imagen"], "banner.png", { type: "image/png" });

    await expect(createBanner(file)).resolves.toEqual(banner);

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];

    expect(url).toMatch(/\/banners$/);
    expect(init.method).toBe("POST");
    expect(init.body).toBeInstanceOf(FormData);
    expect((init.body as FormData).get("image")).toBe(file);
    expect(new Headers(init.headers).has("Content-Type")).toBe(false);
  });

  it("actualiza la posición de un banner por id", async () => {
    const updated = { ...banner, position: 2 };
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(updated));
    vi.stubGlobal("fetch", fetchMock);

    await expect(updateBannerPosition("banner-1", 2)).resolves.toEqual(updated);

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];

    expect(url).toMatch(/\/banners\/banner-1$/);
    expect(init.method).toBe("PATCH");
    expect(init.body).toBeInstanceOf(FormData);
    expect((init.body as FormData).get("position")).toBe("2");
  });

  it("elimina un banner por id", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 204,
    } as Response);
    vi.stubGlobal("fetch", fetchMock);

    await expect(deleteBanner("banner-1")).resolves.toBeUndefined();

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];

    expect(url).toMatch(/\/banners\/banner-1$/);
    expect(init.method).toBe("DELETE");
  });
});
