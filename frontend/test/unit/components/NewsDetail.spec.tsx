import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import NewsDetail from "@/components/news/NewsDetail";
import { ApiError } from "@/lib/api";
import { getNewsById, getRelatedNews } from "@/lib/news";

vi.mock("@/lib/news", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/news")>();

  return {
    ...actual,
    getNewsById: vi.fn(),
    getRelatedNews: vi.fn(),
  };
});

const mockedGetNewsById = vi.mocked(getNewsById);
const mockedGetRelatedNews = vi.mocked(getRelatedNews);

const news = {
  id: "news-1",
  title: "Nueva jornada solidaria",
  subtitle: "Un encuentro para compartir.",
  bodyHtml:
    "<p>Una jornada para compartir.</p><h2>Aprender haciendo</h2><p>Cada persona pudo aportar su experiencia.</p>",
  publishedAt: "2026-01-15T12:00:00.000Z",
  category: "Eventos" as const,
  authorId: null,
  imageUrl: "/logo.jpg",
  ttl: "6_months" as const,
  expiresAt: "2026-07-15T12:00:00.000Z",
};

const related = [
  {
    id: "news-2",
    title: "Oficios como punto de partida",
    subtitle: "Construir nuevas oportunidades.",
    excerpt: "Construir nuevas oportunidades.",
    publishedAt: "2026-01-10T12:00:00.000Z",
    category: "Eventos" as const,
    authorId: null,
    imageUrl: "/logo.jpg",
    expiresAt: "2026-07-10T12:00:00.000Z",
  },
  {
    id: "news-3",
    title: "Pequeñas acciones que nos acercan",
    subtitle: "El valor de poner el tiempo al servicio de otros.",
    excerpt: "El valor de poner el tiempo al servicio de otros.",
    publishedAt: "2026-01-05T12:00:00.000Z",
    category: "Donaciones" as const,
    authorId: null,
    imageUrl: "/logo.jpg",
    expiresAt: "2026-07-05T12:00:00.000Z",
  },
];

describe("NewsDetail", () => {
  beforeEach(() => {
    mockedGetNewsById.mockReset();
    mockedGetRelatedNews.mockReset();
  });

  it("muestra la noticia, el cuerpo y las relacionadas", async () => {
    mockedGetNewsById.mockResolvedValue(news);
    mockedGetRelatedNews.mockResolvedValue(related);

    render(<NewsDetail newsId="news-1" />);

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Nueva jornada solidaria",
      }),
    ).toBeInTheDocument();
    expect(screen.getByText("Un encuentro para compartir.")).toBeInTheDocument();
    expect(screen.getAllByText("Eventos").length).toBeGreaterThan(0);
    expect(
      screen.getByRole("heading", { level: 2, name: "Aprender haciendo" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Volver a noticias" }),
    ).toHaveAttribute("href", "/noticias");

    expect(
      await screen.findByRole("heading", { level: 2, name: "Más noticias" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", {
        name: "Ver noticia: Oficios como punto de partida",
      }),
    ).toHaveAttribute("href", "/noticias/news-2");
  });

  it("muestra el estado no encontrado para un 404", async () => {
    mockedGetNewsById.mockRejectedValue(new ApiError(404));

    render(<NewsDetail newsId="missing" />);

    expect(
      await screen.findByRole("heading", {
        name: "No encontramos esta noticia.",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Volver a noticias" }),
    ).toHaveAttribute("href", "/noticias");
  });

  it("muestra un error de carga para otros fallos", async () => {
    mockedGetNewsById.mockRejectedValue(new ApiError(500));

    render(<NewsDetail newsId="news-1" />);

    expect(
      await screen.findByRole("heading", {
        name: "No pudimos cargar esta noticia.",
      }),
    ).toBeInTheDocument();
  });
});
