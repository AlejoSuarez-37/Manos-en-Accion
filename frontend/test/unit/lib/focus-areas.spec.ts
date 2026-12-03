import { describe, expect, it, vi } from "vitest";
import { getFocusArea, getFocusAreas } from "@/lib/focus-areas";

const area = {
  id: "area-1",
  name: "Educación",
  description: "Acompañamos trayectorias educativas.",
  imageUrl: "/logo.jpg",
  workshops: [],
};

function jsonResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: vi.fn().mockResolvedValue(body),
  } as unknown as Response;
}

describe("focus areas", () => {
  it("consulta el listado y el detalle del eje", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse([area]))
      .mockResolvedValueOnce(jsonResponse(area));
    vi.stubGlobal("fetch", fetchMock);

    await expect(getFocusAreas()).resolves.toEqual([area]);
    await expect(getFocusArea("area-1")).resolves.toEqual(area);

    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      expect.stringMatching(/\/focus-areas$/),
      expect.anything(),
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      expect.stringMatching(/\/focus-areas\/area-1$/),
      expect.anything(),
    );
  });

  it("codifica el id del eje en la URL", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(area));
    vi.stubGlobal("fetch", fetchMock);

    await getFocusArea("área 1");

    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringMatching(/\/focus-areas\/%C3%A1rea%201$/),
      expect.anything(),
    );
  });
});
