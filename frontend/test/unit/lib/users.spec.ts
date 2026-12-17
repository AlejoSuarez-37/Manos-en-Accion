import { describe, expect, it, vi } from "vitest";
import {
  createEditor,
  deleteEditor,
  getUsers,
  resetEditorPassword,
  updateEditor,
} from "@/lib/users";

const editor = {
  id: "editor-1",
  email: "editor@example.com",
  name: "Editora",
  role: "editor" as const,
};

function jsonResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: vi.fn().mockResolvedValue(body),
  } as unknown as Response;
}

describe("users", () => {
  it("lista usuarios", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse([editor]));
    vi.stubGlobal("fetch", fetchMock);

    await expect(getUsers()).resolves.toEqual([editor]);

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];

    expect(url).toMatch(/\/users$/);
    expect(init.method).toBeUndefined();
  });

  it("crea un editor forzando el rol", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(editor, 201));
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      createEditor({
        name: "Editora",
        email: "editor@example.com",
        password: "PasswordSegura123",
      }),
    ).resolves.toEqual(editor);

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];

    expect(url).toMatch(/\/users$/);
    expect(init.method).toBe("POST");
    expect(init.body).toBe(
      JSON.stringify({
        name: "Editora",
        email: "editor@example.com",
        password: "PasswordSegura123",
        role: "editor",
      }),
    );
  });

  it("actualiza un editor", async () => {
    const updated = { ...editor, name: "Editora Nueva" };
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(updated));
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      updateEditor("editor-1", {
        name: "Editora Nueva",
        email: "nueva@example.com",
      }),
    ).resolves.toEqual(updated);

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];

    expect(url).toMatch(/\/users\/editor-1$/);
    expect(init.method).toBe("PATCH");
    expect(init.body).toBe(
      JSON.stringify({
        name: "Editora Nueva",
        email: "nueva@example.com",
      }),
    );
  });

  it("elimina un editor y resuelve sin cuerpo", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse(null, 204));
    vi.stubGlobal("fetch", fetchMock);

    await expect(deleteEditor("editor-1")).resolves.toBeUndefined();

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];

    expect(url).toMatch(/\/users\/editor-1$/);
    expect(init.method).toBe("DELETE");
  });

  it("restablece la contraseña y devuelve la temporal", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(
        jsonResponse({ temporaryPassword: "TempPassword123456" }),
      );
    vi.stubGlobal("fetch", fetchMock);

    await expect(resetEditorPassword("editor-1")).resolves.toEqual({
      temporaryPassword: "TempPassword123456",
    });

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];

    expect(url).toMatch(/\/users\/editor-1\/password\/reset$/);
    expect(init.method).toBe("POST");
  });
});
