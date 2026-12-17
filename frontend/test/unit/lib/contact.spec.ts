import { describe, expect, it, vi } from "vitest";
import {
  sendCorporateContact,
  sendDonationContact,
  sendVolunteerContact,
} from "@/lib/contact";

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

describe("sendVolunteerContact", () => {
  it("envía el POST de voluntariado con el body serializado", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse({ message: "Consulta enviada correctamente." }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const input = { email: "voluntario@example.com", message: "Quiero sumarme." };

    await expect(sendVolunteerContact(input)).resolves.toEqual({
      message: "Consulta enviada correctamente.",
    });

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/\/api\/contact\/volunteer$/);
    expect(init.method).toBe("POST");
    expect(init.body).toBe(JSON.stringify(input));
  });
});

describe("sendDonationContact", () => {
  it("envía el POST de donaciones con el body serializado", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse({ message: "Consulta enviada correctamente." }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const input = { email: "donante@example.com", message: "¿Cómo dono?" };

    await expect(sendDonationContact(input)).resolves.toEqual({
      message: "Consulta enviada correctamente.",
    });

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/\/api\/contact\/donation$/);
    expect(init.method).toBe("POST");
    expect(init.body).toBe(JSON.stringify(input));
  });
});
