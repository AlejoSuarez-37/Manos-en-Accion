import { describe, expect, it, vi } from "vitest";
import { getNewsById, getRelatedNews } from "@/lib/news";

function jsonResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: vi.fn().mockResolvedValue(body),
  } as unknown as Response;
}

const news = {
  id: "news-1",
  title: "Nueva jornada solidaria",
  subtitle: "Un encuentro para compartir.",
  bodyHtml: "<p>Una jornada para compartir.</p>",
  publishedAt: "2026-01-15T12:00:00.000Z",
  category: "Institucional",
  authorId: null,
  imageUrl: "/logo.jpg",
};

const relatedNews = [
  {
    ...news,
    id: "news-2",
    title: "Oficios como punto de partida",
    excerpt: "Construir nuevas oportunidades.",
  },
  {
    ...news,
    id: "news-3",
    title: "Pequeñas acciones que nos acercan",
    excerpt: "El valor de poner el tiempo al servicio de otros.",
  },
];

describe("news", () => {
  it("consulta el detalle de la noticia por id", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(news));
    vi.stubGlobal("fetch", fetchMock);

    await expect(getNewsById("news 1")).resolves.toEqual(news);

    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringMatching(/\/news\/news%201$/),
      expect.anything(),
    );
  });

  it("excluye la noticia actual y limita las relacionadas", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse({
        items: [news, ...relatedNews],
        total: 3,
        page: 1,
        limit: 4,
        totalPages: 1,
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    await expect(getRelatedNews("news-1", undefined, 2)).resolves.toEqual(
      relatedNews,
    );

    const [url] = fetchMock.mock.calls[0] as [string, RequestInit];

    expect(url).toMatch(/\/news\?limit=4$/);
  });

  it("prioriza las noticias de la misma categoría", async () => {
    const sameCategory = [
      { ...relatedNews[0], category: "Institucional" as const },
      { ...relatedNews[1], category: "Institucional" as const },
    ];
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse({
        items: [news, ...sameCategory],
        total: 3,
        page: 1,
        limit: 3,
        totalPages: 1,
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      getRelatedNews("news-1", "Institucional", 2),
    ).resolves.toEqual(sameCategory);

    expect(fetchMock).toHaveBeenCalledTimes(1);

    const [url] = fetchMock.mock.calls[0] as [string, RequestInit];

    expect(url).toMatch(/\/news\?category=Institucional&limit=3$/);
  });

  it("completa con las últimas noticias si no alcanzan las de la categoría", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        jsonResponse({
          items: [news, relatedNews[0]],
          total: 2,
          page: 1,
          limit: 3,
          totalPages: 1,
        }),
      )
      .mockResolvedValueOnce(
        jsonResponse({
          items: [news, ...relatedNews],
          total: 3,
          page: 1,
          limit: 4,
          totalPages: 1,
        }),
      );
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      getRelatedNews("news-1", "Institucional", 2),
    ).resolves.toEqual(relatedNews);

    const [firstUrl] = fetchMock.mock.calls[0] as [string, RequestInit];
    const [secondUrl] = fetchMock.mock.calls[1] as [string, RequestInit];

    expect(firstUrl).toMatch(/\/news\?category=Institucional&limit=3$/);
    expect(secondUrl).toMatch(/\/news\?limit=4$/);
  });
});
