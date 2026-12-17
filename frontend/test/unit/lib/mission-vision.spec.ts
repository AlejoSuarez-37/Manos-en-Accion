import { describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api";
import {
  createMissionVision,
  deleteMissionVision,
  getMissionVision,
  updateMissionVision,
} from "@/lib/mission-vision";

const content = {
  whoWeAre: "Somos una asociación civil.",
  mission: "Acompañamos trayectorias.",
  vision: "Construir oportunidades.",
  updatedAt: "2026-01-15T12:00:00.000Z",
};

function jsonResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: vi.fn().mockResolvedValue(body),
  } as unknown as Response;
}

describe("mission-vision", () => {
  it("consulta la información institucional", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(content));
    vi.stubGlobal("fetch", fetchMock);

    await expect(getMissionVision()).resolves.toEqual(content);

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];

    expect(url).toMatch(/\/mission-vision$/);
    expect(init.method).toBeUndefined();
  });

  it("crea la información institucional con JSON", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(content, 201));
    vi.stubGlobal("fetch", fetchMock);

    const input = {
      whoWeAre: "Somos una asociación civil.",
      mission: "Acompañamos trayectorias.",
      vision: "Construir oportunidades.",
    };

    await expect(createMissionVision(input)).resolves.toEqual(content);

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];

    expect(url).toMatch(/\/mission-vision$/);
    expect(init.method).toBe("POST");
    expect(new Headers(init.headers).get("content-type")).toBe(
      "application/json",
    );
    expect(JSON.parse(String(init.body))).toEqual(input);
  });

  it("actualiza la información institucional de forma parcial", async () => {
    const updated = { ...content, mission: "Nueva misión." };
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(updated));
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      updateMissionVision({ mission: "Nueva misión." }),
    ).resolves.toEqual(updated);

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];

    expect(url).toMatch(/\/mission-vision$/);
    expect(init.method).toBe("PATCH");
    expect(JSON.parse(String(init.body))).toEqual({
      mission: "Nueva misión.",
    });
  });

  it("elimina la información institucional", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 204,
    } as Response);
    vi.stubGlobal("fetch", fetchMock);

    await expect(deleteMissionVision()).resolves.toBeUndefined();

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];

    expect(url).toMatch(/\/mission-vision$/);
    expect(init.method).toBe("DELETE");
  });

  it("propaga el estado HTTP cuando la API falla", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(jsonResponse({ message: "Error" }, 500));
    vi.stubGlobal("fetch", fetchMock);

    await expect(getMissionVision()).rejects.toEqual(new ApiError(500));
  });
});
