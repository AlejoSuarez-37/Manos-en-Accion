import { describe, expect, it, vi } from "vitest";
import { sendCorporateContact } from "@/lib/contact";

function jsonResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: vi.fn().mockResolvedValue(body),
  } as unknown as Response;
}

describe("sendCorporateContact", () => {
  it("envía el POST corporativo con el body serializado", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse({ message: "Consulta enviada correctamente." }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const input = {
      email: "empresa@example.com",
      title: "Propuesta de alianza",
      message: "Nos gustaría colaborar.",
    };

    await expect(sendCorporateContact(input)).resolves.toEqual({
      message: "Consulta enviada correctamente.",
    });

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];

    expect(url).toMatch(/\/api\/contact\/corporate$/);
    expect(init.method).toBe("POST");
    expect(init.body).toBe(JSON.stringify(input));
    expect(new Headers(init.headers).get("Content-Type")).toBe(
      "application/json",
    );
  });
});
