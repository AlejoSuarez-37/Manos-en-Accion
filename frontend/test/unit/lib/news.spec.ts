import { describe, expect, it, vi } from "vitest";
import {
  createNews,
  deleteNews,
  getNews,
  getNewsById,
  getRelatedNews,
  newsExcerpt,
  updateNews,
  type NewsInput,
  type PublicNews,
} from "@/lib/news";

const news: PublicNews = {
  id: "news-1",
  title: "Nueva jornada solidaria",
  subtitle: "Un encuentro para compartir.",
  bodyHtml: "<p>Una jornada para compartir.</p>",
  publishedAt: "2026-01-15T12:00:00.000Z",
  category: "Eventos",
  authorId: null,
  imageUrl: "/logo.jpg",
  ttl: "6_months",
  expiresAt: "2026-07-15T12:00:00.000Z",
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

function jsonResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: vi.fn().mockResolvedValue(body),
  } as unknown as Response;
}

describe("news", () => {
  it("consulta el listado paginado sin parámetros por defecto", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse({ items: [news], total: 1, page: 1, limit: 10, totalPages: 1 }),
    );
    vi.stubGlobal("fetch", fetchMock);

    await getNews();

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];

    expect(url).toMatch(/\/news$/);
    expect(init.method).toBeUndefined();
  });

  it("construye la query con página, límite y categoría", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse({ items: [], total: 0, page: 2, limit: 20, totalPages: 1 }),
    );
    vi.stubGlobal("fetch", fetchMock);

    await getNews({ page: 2, limit: 20, category: "Donaciones" });

    const [url] = fetchMock.mock.calls[0] as [string, RequestInit];

    expect(url).toContain("/news?");
    expect(url).toContain("page=2");
    expect(url).toContain("limit=20");
    expect(url).toContain("category=Donaciones");
  });

  it("consulta el detalle de la noticia por id", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(news));
    vi.stubGlobal("fetch", fetchMock);

    await expect(getNewsById("news 1")).resolves.toEqual(news);

    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringMatching(/\/news\/news%201$/),
      expect.anything(),
    );
  });

  it("obtiene el detalle de una noticia por id", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(news));
    vi.stubGlobal("fetch", fetchMock);

    await expect(getNewsById("news-1")).resolves.toEqual(news);

    const [url] = fetchMock.mock.calls[0] as [string, RequestInit];

    expect(url).toMatch(/\/news\/news-1$/);
  });

  it("excluye la noticia actual y limita las relacionadas", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse({
        items: [news, ...relatedNews],
        total: 4,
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
      { ...relatedNews[0], category: "Eventos" as const },
      { ...relatedNews[1], category: "Eventos" as const },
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
      getRelatedNews("news-1", "Eventos", 2),
    ).resolves.toEqual(sameCategory);

    expect(fetchMock).toHaveBeenCalledTimes(1);

    const [url] = fetchMock.mock.calls[0] as [string, RequestInit];

    expect(url).toMatch(/\/news\?category=Eventos&limit=3$/);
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
      getRelatedNews("news-1", "Eventos", 2),
    ).resolves.toEqual(relatedNews);

    const [firstUrl] = fetchMock.mock.calls[0] as [string, RequestInit];
    const [secondUrl] = fetchMock.mock.calls[1] as [string, RequestInit];

    expect(firstUrl).toMatch(/\/news\?category=Eventos&limit=3$/);
    expect(secondUrl).toMatch(/\/news\?limit=4$/);
  });

  it("crea una noticia enviando los campos como FormData", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(news, 201));
    vi.stubGlobal("fetch", fetchMock);
    const file = new File(["imagen"], "noticia.png", { type: "image/png" });
    const input: NewsInput = {
      title: "Noticia de ejemplo",
      subtitle: "Un subtítulo",
      bodyHtml: "<p>Cuerpo de la noticia</p>",
      category: "Eventos",
      ttl: "6_months",
    };

    await expect(createNews(input, file)).resolves.toEqual(news);

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];

    expect(url).toMatch(/\/news$/);
    expect(init.method).toBe("POST");
    expect(init.body).toBeInstanceOf(FormData);
    expect((init.body as FormData).get("title")).toBe("Noticia de ejemplo");
    expect((init.body as FormData).get("subtitle")).toBe("Un subtítulo");
    expect((init.body as FormData).get("bodyHtml")).toBe(
      "<p>Cuerpo de la noticia</p>",
    );
    expect((init.body as FormData).get("category")).toBe("Eventos");
    expect((init.body as FormData).get("ttl")).toBe("6_months");
    expect((init.body as FormData).get("image")).toBe(file);
  });

  it("omite el subtítulo al crear cuando es null", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(news, 201));
    vi.stubGlobal("fetch", fetchMock);
    const file = new File(["imagen"], "noticia.png", { type: "image/png" });

    await createNews(
      {
        title: "Sin subtítulo",
        subtitle: null,
        bodyHtml: "<p>Cuerpo</p>",
        category: "Eventos",
        ttl: "indefinite",
      },
      file,
    );

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];

    expect((init.body as FormData).get("subtitle")).toBeNull();
    expect((init.body as FormData).get("ttl")).toBe("indefinite");
  });

  it("actualiza una noticia con los campos provistos y la imagen opcional", async () => {
    const updated = { ...news, title: "Título corregido" };
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(updated));
    vi.stubGlobal("fetch", fetchMock);
    const file = new File(["imagen"], "nueva.png", { type: "image/png" });

    await expect(
      updateNews("news-1", { title: "Título corregido" }, file),
    ).resolves.toEqual(updated);

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];

    expect(url).toMatch(/\/news\/news-1$/);
    expect(init.method).toBe("PATCH");
    expect(init.body).toBeInstanceOf(FormData);
    expect((init.body as FormData).get("title")).toBe("Título corregido");
    expect((init.body as FormData).get("subtitle")).toBeNull();
    expect((init.body as FormData).get("image")).toBe(file);
  });

  it("envía el subtítulo vacío al actualizar cuando pasa a null", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(news));
    vi.stubGlobal("fetch", fetchMock);

    await updateNews("news-1", { subtitle: null });

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];

    expect((init.body as FormData).get("subtitle")).toBe("");
  });

  it("envía el ttl al actualizar", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(news));
    vi.stubGlobal("fetch", fetchMock);

    await updateNews("news-1", { ttl: "12_months" });

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];

    expect((init.body as FormData).get("ttl")).toBe("12_months");
  });

  it("elimina una noticia por id", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 204,
    } as Response);
    vi.stubGlobal("fetch", fetchMock);

    await expect(deleteNews("news-1")).resolves.toBeUndefined();

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];

    expect(url).toMatch(/\/news\/news-1$/);
    expect(init.method).toBe("DELETE");
  });
});

describe("newsExcerpt", () => {
  it("quita las etiquetas HTML y normaliza los espacios", () => {
    expect(newsExcerpt("<p>Hola <strong>mundo</strong></p>")).toBe("Hola mundo");
  });

  it("decodifica las entidades HTML", () => {
    expect(newsExcerpt("A &amp; B &lt; C")).toBe("A & B < C");
  });

  it("trunca al máximo indicado y agrega puntos suspensivos", () => {
    const text = "a".repeat(300);

    const result = newsExcerpt(text, 200);

    expect(result).toHaveLength(201);
    expect(result).toBe(`${"a".repeat(200)}…`);
  });

  it("devuelve un string vacío cuando no queda texto", () => {
    expect(newsExcerpt("<p>  </p>")).toBe("");
    expect(newsExcerpt("")).toBe("");
  });
});
