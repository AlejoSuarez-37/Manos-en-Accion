import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import NewsCard from "@/components/news/NewsCard";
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

describe("NewsCard", () => {
  it("muestra título, categoría y excerpt cuando no hay subtítulo", () => {
    render(<NewsCard news={news} />);

    expect(screen.getByRole("heading", { name: "Nueva jornada solidaria" })).toBeInTheDocument();
    expect(screen.getByText("Eventos")).toBeInTheDocument();
    expect(screen.getByText("Resumen de la noticia.")).toBeInTheDocument();
  });

  it("muestra el subtítulo en lugar del excerpt cuando está presente", () => {
    render(
      <NewsCard
        news={{ ...news, subtitle: "Un encuentro para compartir." }}
      />,
    );

    expect(screen.getByText("Un encuentro para compartir.")).toBeInTheDocument();
    expect(screen.queryByText("Resumen de la noticia.")).not.toBeInTheDocument();
  });

  it("renderiza la imagen con el título como alt", () => {
    render(<NewsCard news={news} />);

    expect(
      screen.getByRole("img", { name: "Nueva jornada solidaria" }),
    ).toBeInTheDocument();
  });

  it("no renderiza imagen cuando no hay imageUrl", () => {
    render(<NewsCard news={{ ...news, imageUrl: "" }} />);

    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });
});
