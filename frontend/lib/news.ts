import { api } from "./api";

export type NewsCategory =
  | "Institucional"
  | "Actividades"
  | "Voluntariado"
  | "Proyectos"
  | "General";

export const NEWS_CATEGORIES: NewsCategory[] = [
  "Institucional",
  "Actividades",
  "Voluntariado",
  "Proyectos",
  "General",
];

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

export interface PublicNewsListItem {
  id: string;
  title: string;
  subtitle: string | null;
  excerpt: string;
  publishedAt: string;
  category: NewsCategory;
  authorId: string | null;
  imageUrl: string;
}

export interface PaginatedNews {
  items: PublicNewsListItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface NewsQuery {
  search?: string;
  category?: NewsCategory;
  page?: number;
  limit?: number;
}

export interface NewsPageLink {
  page: number;
  search?: string;
  category?: NewsCategory;
}

export function getNews({
  search,
  category,
  page,
  limit,
}: NewsQuery = {}): Promise<PaginatedNews> {
  const params = new URLSearchParams();
  if (search) params.set("search", search);
  if (category) params.set("category", category);
  if (page && page > 1) params.set("page", String(page));
  if (limit) params.set("limit", String(limit));

  const query = params.toString();
  return api<PaginatedNews>(query ? `/news?${query}` : "/news");
}

export async function getLatestNews(limit = 3): Promise<PublicNewsListItem[]> {
  const { items } = await getNews({ limit });
  return items;
}

export function newsPageHref({ page, search, category }: NewsPageLink): string {
  const params = new URLSearchParams();
  if (search) params.set("search", search);
  if (category) params.set("category", category);
  if (page > 1) params.set("page", String(page));

  const query = params.toString();
  return query ? `/noticias?${query}` : "/noticias";
}