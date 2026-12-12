import { describe, expect, it, vi } from "vitest";
import { getSponsors } from "@/lib/sponsors";

const sponsor = {
  id: "sponsor-1",
  name: "NORTE",
  category: "corporate_support" as const,
  websiteUrl: "https://example.com/norte",
  imageUrl: "/logo.jpg",
};

function jsonResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: vi.fn().mockResolvedValue(body),
  } as unknown as Response;
}

describe("sponsors", () => {
  it("consulta el listado completo", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse([sponsor]));
    vi.stubGlobal("fetch", fetchMock);

    await expect(getSponsors()).resolves.toEqual([sponsor]);

    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringMatching(/\/sponsors$/),
      expect.anything(),
    );
  });

  it("filtra el listado por categoría", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse([sponsor]));
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      getSponsors("corporate_support"),
    ).resolves.toEqual([sponsor]);

    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringMatching(/\/sponsors\?category=corporate_support$/),
      expect.anything(),
    );
  });

  it("propaga el error de la API", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(jsonResponse({ message: "boom" }, 500)),
    );

    await expect(getSponsors()).rejects.toThrow("API error: 500");
  });
});
