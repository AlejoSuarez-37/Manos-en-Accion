import { describe, expect, it, vi } from "vitest";
import {
  createSocialLink,
  deleteSocialLink,
  getSocialLinks,
  updateSocialLink,
} from "@/lib/social-links";

const link = {
  id: "social-1",
  position: 1,
  name: "YouTube",
  url: "https://www.youtube.com/user/MANOSENACCIONARG",
  icon: "youtube" as const,
};

function jsonResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: vi.fn().mockResolvedValue(body),
  } as unknown as Response;
}

describe("social-links", () => {
  it("obtiene las redes sociales", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse([link]));
    vi.stubGlobal("fetch", fetchMock);

    await expect(getSocialLinks()).resolves.toEqual([link]);

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toEqual(expect.stringMatching(/\/social-links$/));
    expect(init.method ?? "GET").toBe("GET");
  });

  it("crea una red social enviando JSON", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(link, 201));
    vi.stubGlobal("fetch", fetchMock);
    const input = {
      name: "YouTube",
      url: link.url,
      icon: "youtube" as const,
    };

    await expect(createSocialLink(input)).resolves.toEqual(link);

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toEqual(expect.stringMatching(/\/social-links$/));
    expect(init.method).toBe("POST");
    expect(new Headers(init.headers).get("Content-Type")).toBe(
      "application/json",
    );
    expect(JSON.parse(String(init.body))).toEqual(input);
  });

  it("actualiza una red social enviando JSON", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(link));
    vi.stubGlobal("fetch", fetchMock);
    const input = { name: "Canal", position: 2 };

    await expect(updateSocialLink("social-1", input)).resolves.toEqual(link);

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toEqual(expect.stringMatching(/\/social-links\/social-1$/));
    expect(init.method).toBe("PATCH");
    expect(JSON.parse(String(init.body))).toEqual(input);
  });

  it("elimina una red social", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(null, 204));
    vi.stubGlobal("fetch", fetchMock);

    await expect(deleteSocialLink("social-1")).resolves.toBeUndefined();

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toEqual(expect.stringMatching(/\/social-links\/social-1$/));
    expect(init.method).toBe("DELETE");
  });
});
