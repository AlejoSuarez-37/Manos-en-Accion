import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import NewsManager from "@/components/admin/NewsManager";
import {
  deleteNews,
  getNews,
  getNewsById,
  type PaginatedNews,
  type PublicNews,
} from "@/lib/news";

const router = vi.hoisted(() => ({ replace: vi.fn() }));
const newsApi = vi.hoisted(() => ({
  getNews: vi.fn(),
  getNewsById: vi.fn(),
  createNews: vi.fn(),
  updateNews: vi.fn(),
  deleteNews: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => router,
}));

vi.mock("@/lib/news", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/news")>();
  return { ...actual, ...newsApi };
});

const mockedGetNews = vi.mocked(getNews);
const mockedGetNewsById = vi.mocked(getNewsById);
const mockedDeleteNews = vi.mocked(deleteNews);

const newsList: PaginatedNews = {
  items: [
    {
      id: "news-1",
      title: "Noticia publicada",
      subtitle: null,
      excerpt: "Resumen de la noticia.",
      publishedAt: "2026-01-15T12:00:00.000Z",
      category: "Eventos",
      authorId: null,
      imageUrl: "/logo.jpg",
      expiresAt: "2026-07-15T12:00:00.000Z",
    },
  ],
  total: 1,
  page: 1,
  limit: 20,
  totalPages: 1,
};

const fullNews: PublicNews = {
  id: "news-1",
  title: "Noticia publicada",
  subtitle: null,
  bodyHtml: "<p>Resumen de la noticia.</p>",
  publishedAt: "2026-01-15T12:00:00.000Z",
  category: "Eventos",
  authorId: null,
  imageUrl: "/logo.jpg",
  ttl: "6_months",
  expiresAt: "2026-07-15T12:00:00.000Z",
};

describe("NewsManager", () => {
  beforeEach(() => {
    router.replace.mockReset();
    mockedGetNews.mockReset();
    mockedGetNewsById.mockReset();
    mockedDeleteNews.mockReset();
    mockedGetNews.mockResolvedValue(newsList);
    Object.defineProperty(URL, "createObjectURL", {
      configurable: true,
      value: vi.fn(() => "blob:preview"),
    });
    Object.defineProperty(URL, "revokeObjectURL", {
      configurable: true,
      value: vi.fn(),
    });
  });

  it("carga y muestra las noticias publicadas", async () => {
    render(<NewsManager />);

    expect(await screen.findByText("Noticia publicada")).toBeInTheDocument();
    expect(mockedGetNews).toHaveBeenCalledWith({
      page: 1,
      limit: 20,
      category: undefined,
    });
    expect(
      screen.getByRole("heading", { name: "Nueva noticia" }),
    ).toBeInTheDocument();
  });

  it("filtra por categoría y vuelve a la primera página", async () => {
    const user = userEvent.setup();

    render(<NewsManager />);
    await screen.findByText("Noticia publicada");

    await user.selectOptions(
      screen.getByLabelText("Filtrar por categoría"),
      "Actividades Luchetti",
    );

    await waitFor(() => {
      expect(mockedGetNews).toHaveBeenLastCalledWith({
        page: 1,
        limit: 20,
        category: "Actividades Luchetti",
      });
    });
  });

  it("carga la noticia completa al editar", async () => {
    const user = userEvent.setup();
    mockedGetNewsById.mockResolvedValue(fullNews);

    render(<NewsManager />);
    await screen.findByText("Noticia publicada");

    await user.click(screen.getByRole("button", { name: "Editar" }));

    expect(mockedGetNewsById).toHaveBeenCalledWith("news-1");
    expect(
      await screen.findByRole("heading", { name: "Editar noticia" }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Título")).toHaveValue("Noticia publicada");
  });

  it("elimina una noticia después de confirmar", async () => {
    const user = userEvent.setup();
    mockedDeleteNews.mockResolvedValue(undefined);

    render(<NewsManager />);
    await screen.findByText("Noticia publicada");

    await user.click(screen.getByRole("button", { name: "Eliminar" }));

    expect(
      screen.getByText("¿Eliminar esta noticia?"),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Sí, eliminar" }));

    expect(mockedDeleteNews).toHaveBeenCalledWith("news-1");
    expect(await screen.findByRole("status")).toHaveTextContent(
      "Noticia eliminada correctamente.",
    );
    await waitFor(() => {
      expect(mockedGetNews).toHaveBeenCalledTimes(2);
    });
  });

  it("permite reintentar cuando falla la carga inicial", async () => {
    mockedGetNews
      .mockRejectedValueOnce(new Error("network"))
      .mockResolvedValueOnce(newsList);

    render(<NewsManager />);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "No pudimos cargar las noticias.",
    );

    fireEvent.click(screen.getByRole("button", { name: "Reintentar" }));

    expect(await screen.findByText("Noticia publicada")).toBeInTheDocument();
  });

  it("muestra el estado vacío sin noticias", async () => {
    mockedGetNews.mockResolvedValue({
      items: [],
      total: 0,
      page: 1,
      limit: 20,
      totalPages: 1,
    });

    render(<NewsManager />);

    expect(
      await screen.findByText("Todavía no hay noticias publicadas."),
    ).toBeInTheDocument();
  });

  it("redirige al login cuando la sesión expiró", async () => {
    const { ApiError } = await import("@/lib/api");
    mockedGetNews.mockRejectedValue(new ApiError(401));

    render(<NewsManager />);

    await waitFor(() => {
      expect(router.replace).toHaveBeenCalledWith("/login");
    });
  });
});
