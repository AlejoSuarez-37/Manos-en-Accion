import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import NewsListItem from "@/components/news/NewsListItem";
import type { PublicNewsListItem } from "@/lib/news";

const news: PublicNewsListItem = {
  id: "news-1",
  title: "Nueva jornada solidaria",
  subtitle: null,
  excerpt: "Resumen de la noticia.",
  publishedAt: "2026-01-15T12:00:00.000Z",
  category: "Eventos",
  authorId: null,
  imageUrl: "/logo.jpg",
  expiresAt: "2026-07-15T12:00:00.000Z",
};

describe("NewsListItem", () => {
  it("enlaza al detalle y muestra Ver más en el listado público", () => {
    render(<NewsListItem news={news} index={0} />);

    expect(
      screen.getByRole("link", { name: "Ver noticia: Nueva jornada solidaria" }),
    ).toHaveAttribute("href", "/noticias/news-1");
    expect(screen.getByText("Ver más")).toBeInTheDocument();
  });

  it("en modo preview no enlaza al detalle ni muestra Ver más", () => {
    render(<NewsListItem news={news} index={0} preview />);

    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(screen.queryByText("Ver más")).not.toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Nueva jornada solidaria" }),
    ).toBeInTheDocument();
  });
});
