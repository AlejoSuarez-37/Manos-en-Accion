import { describe, expect, it, vi } from "vitest";
import {
  createSponsor,
  deleteSponsor,
  getSponsors,
  updateSponsor,
} from "@/lib/sponsors";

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

  it("crea una marca enviando el logo como multipart", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(sponsor, 201));
    vi.stubGlobal("fetch", fetchMock);
    const file = new File(["logo"], "norte.png", { type: "image/png" });

    await expect(
      createSponsor(
        {
          name: "NORTE",
          category: "corporate_support",
          websiteUrl: "https://example.com/norte",
        },
        file,
      ),
    ).resolves.toEqual(sponsor);

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    const body = init.body as FormData;

    expect(fetchMock.mock.calls[0][0]).toEqual(
      expect.stringMatching(/\/sponsors$/),
    );
    expect(init.method).toBe("POST");
    expect(body.get("name")).toBe("NORTE");
    expect(body.get("category")).toBe("corporate_support");
    expect(body.get("websiteUrl")).toBe("https://example.com/norte");
    expect(body.get("image")).toBe(file);
  });

  it("actualiza una marca y permite limpiar el sitio web", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse({ ...sponsor, websiteUrl: null }),
    );
    vi.stubGlobal("fetch", fetchMock);

    await updateSponsor("sponsor-1", {
      name: "NORTE",
      category: "corporate_support",
      websiteUrl: null,
    });

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    const body = init.body as FormData;

    expect(fetchMock.mock.calls[0][0]).toEqual(
      expect.stringMatching(/\/sponsors\/sponsor-1$/),
    );
    expect(init.method).toBe("PATCH");
    expect(body.get("name")).toBe("NORTE");
    expect(body.get("websiteUrl")).toBe("");
    expect(body.has("image")).toBe(false);
  });

  it("elimina una marca", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(null, 204));
    vi.stubGlobal("fetch", fetchMock);

    await expect(deleteSponsor("sponsor-1")).resolves.toBeUndefined();

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toEqual(expect.stringMatching(/\/sponsors\/sponsor-1$/));
    expect(init.method).toBe("DELETE");
  });
});
