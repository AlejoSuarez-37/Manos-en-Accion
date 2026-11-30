import { api } from "./api";

export type NewsCategory =
  | "Institucional"
  | "Actividades"
  | "Voluntariado"
  | "Proyectos"
  | "General";

export interface PublicNews {
  id: string;
  title: string;
  subtitle: string | null;
  bodyHtml: string;
  publishedAt: string;
  category: NewsCategory;
  authorId: string | null;
  imageUrl: string;
}

export function getNews(): Promise<PublicNews[]> {
  return api<PublicNews[]>("/news");
}

export async function getLatestNews(limit = 3): Promise<PublicNews[]> {
  const news = await getNews();
  return news.slice(0, limit);
}
