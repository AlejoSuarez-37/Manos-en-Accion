import { describe, expect, it, vi } from "vitest";
import {
  createTeamMember,
  deleteTeamMember,
  getTeamMembers,
  updateTeamMember,
} from "@/lib/team";

const member = {
  id: "team-1",
  position: 1,
  name: "Ana Pérez",
  role: "Coordinadora",
  bio: null,
  imageUrl: "/logo.jpg",
};

function jsonResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: vi.fn().mockResolvedValue(body),
  } as unknown as Response;
}

describe("team", () => {
  it("consulta el listado de miembros", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse([member]));
    vi.stubGlobal("fetch", fetchMock);

    await expect(getTeamMembers()).resolves.toEqual([member]);

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];

    expect(url).toMatch(/\/team-members$/);
    expect(init.method).toBeUndefined();
  });

  it("crea un miembro enviando nombre, rol e imagen", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(member, 201));
    vi.stubGlobal("fetch", fetchMock);
    const file = new File(["imagen"], "ana.png", { type: "image/png" });

    await expect(
      createTeamMember({ name: "Ana Pérez", role: "Coordinadora" }, file),
    ).resolves.toEqual(member);

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];

    expect(url).toMatch(/\/team-members$/);
    expect(init.method).toBe("POST");
    expect(init.body).toBeInstanceOf(FormData);
    expect((init.body as FormData).get("name")).toBe("Ana Pérez");
    expect((init.body as FormData).get("role")).toBe("Coordinadora");
    expect((init.body as FormData).get("image")).toBe(file);
    expect((init.body as FormData).get("bio")).toBeNull();
  });

  it("actualiza nombre y rol sin imagen", async () => {
    const updated = { ...member, name: "Ana Gómez" };
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(updated));
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      updateTeamMember("team-1", { name: "Ana Gómez" }),
    ).resolves.toEqual(updated);

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];

    expect(url).toMatch(/\/team-members\/team-1$/);
    expect(init.method).toBe("PATCH");
    expect((init.body as FormData).get("name")).toBe("Ana Gómez");
    expect((init.body as FormData).get("image")).toBeNull();
  });

  it("actualiza la posición de un miembro", async () => {
    const updated = { ...member, position: 2 };
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(updated));
    vi.stubGlobal("fetch", fetchMock);

    await updateTeamMember("team-1", { position: 2 });

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];

    expect((init.body as FormData).get("position")).toBe("2");
  });

  it("elimina un miembro por id", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 204,
    } as Response);
    vi.stubGlobal("fetch", fetchMock);

    await expect(deleteTeamMember("team-1")).resolves.toBeUndefined();

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];

    expect(url).toMatch(/\/team-members\/team-1$/);
    expect(init.method).toBe("DELETE");
  });
});
