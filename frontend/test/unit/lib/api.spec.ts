import { describe, expect, it, vi } from "vitest";
import { ApiError, api } from "@/lib/api";

function jsonResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: vi.fn().mockResolvedValue(body),
  } as unknown as Response;
}

describe("api", () => {
  it("hace GET, usa credenciales y devuelve el JSON", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ id: "1" }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(api<{ id: string }>("/focus-areas")).resolves.toEqual({
      id: "1",
    });

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];

    expect(url).toMatch(/\/focus-areas$/);
    expect(init.credentials).toBe("include");
    expect(new Headers(init.headers).has("Content-Type")).toBe(false);
  });

  it("devuelve undefined cuando la respuesta no tiene contenido", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 204,
    } as Response);
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      api<void>("/auth/logout", { method: "POST" }),
    ).resolves.toBeUndefined();
  });

  it("agrega Content-Type JSON cuando hay body", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ ok: true }));
    vi.stubGlobal("fetch", fetchMock);

    await api("/api/contact/corporate", {
      method: "POST",
      body: JSON.stringify({ email: "empresa@example.com" }),
    });

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];

    expect(new Headers(init.headers).get("Content-Type")).toBe(
      "application/json",
    );
  });

  it("respeta un Content-Type explícito", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ ok: true }));
    vi.stubGlobal("fetch", fetchMock);

    await api("/test", {
      method: "POST",
      body: "{}",
      headers: { "Content-Type": "application/vnd.api+json" },
    });

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];

    expect(new Headers(init.headers).get("Content-Type")).toBe(
      "application/vnd.api+json",
    );
  });

  it("no agrega Content-Type JSON cuando el body es FormData", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ ok: true }));
    vi.stubGlobal("fetch", fetchMock);

    await api("/upload", {
      method: "POST",
      body: new FormData(),
    });

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];

    expect(new Headers(init.headers).has("Content-Type")).toBe(false);
  });

  it("lanza ApiError con el status cuando la respuesta no es ok", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(null, 404));
    vi.stubGlobal("fetch", fetchMock);

    await expect(api("/missing")).rejects.toMatchObject({
      name: "ApiError",
      status: 404,
    });
    await expect(api("/missing")).rejects.toBeInstanceOf(ApiError);
  });
});
