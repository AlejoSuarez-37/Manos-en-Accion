import { describe, expect, it, vi } from "vitest";
import {
  createSiteLogo,
  deleteSiteLogo,
  getSiteLogo,
  updateSiteLogo,
} from "@/lib/site-logo";

const logo = {
  imageUrl: "/logo.jpg?site-logo=1",
  updatedAt: "2026-01-15T12:00:00.000Z",
};

function jsonResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: vi.fn().mockResolvedValue(body),
  } as unknown as Response;
}

describe("site-logo", () => {
  it("obtiene el logo sin usar caché", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(logo));
    vi.stubGlobal("fetch", fetchMock);

    await expect(getSiteLogo()).resolves.toEqual(logo);

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toEqual(expect.stringMatching(/\/site-logo$/));
    expect(init.cache).toBe("no-store");
  });

  it("propaga el error de la API", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(jsonResponse({ message: "boom" }, 500)),
    );

    await expect(getSiteLogo()).rejects.toThrow("API error: 500");
  });

  it("crea el logo enviando la imagen como multipart", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(logo, 201));
    vi.stubGlobal("fetch", fetchMock);
    const file = new File(["logo"], "logo.png", { type: "image/png" });

    await expect(createSiteLogo(file)).resolves.toEqual(logo);

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    const body = init.body as FormData;

    expect(url).toEqual(expect.stringMatching(/\/site-logo$/));
    expect(init.method).toBe("POST");
    expect(body.get("image")).toBe(file);
  });

  it("actualiza el logo enviando la nueva imagen como multipart", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(logo));
    vi.stubGlobal("fetch", fetchMock);
    const file = new File(["logo"], "nuevo.png", { type: "image/png" });

    await expect(updateSiteLogo(file)).resolves.toEqual(logo);

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    const body = init.body as FormData;

    expect(url).toEqual(expect.stringMatching(/\/site-logo$/));
    expect(init.method).toBe("PATCH");
    expect(body.get("image")).toBe(file);
  });

  it("elimina el logo", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(null, 204));
    vi.stubGlobal("fetch", fetchMock);

    await expect(deleteSiteLogo()).resolves.toBeUndefined();

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toEqual(expect.stringMatching(/\/site-logo$/));
    expect(init.method).toBe("DELETE");
  });
});
