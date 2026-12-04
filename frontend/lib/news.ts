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

export interface NewsInput {
  title: string;
  subtitle: string | null;
  bodyHtml: string;
  category: NewsCategory;
}

export type UpdateNewsInput = Partial<NewsInput>;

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

export function getNewsById(id: string): Promise<PublicNews> {
  return api<PublicNews>(`/news/${id}`);
}

export function createNews(input: NewsInput, image: File): Promise<PublicNews> {
  const body = new FormData();
  body.append("title", input.title);
  if (input.subtitle) body.append("subtitle", input.subtitle);
  body.append("bodyHtml", input.bodyHtml);
  body.append("category", input.category);
  body.append("image", image);

  return api<PublicNews>("/news", { method: "POST", body });
}

export function updateNews(
  id: string,
  input: UpdateNewsInput,
  image?: File | null,
): Promise<PublicNews> {
  const body = new FormData();
  if (input.title !== undefined) body.append("title", input.title);
  if (input.subtitle !== undefined) {
    body.append("subtitle", input.subtitle ?? "");
  }
  if (input.bodyHtml !== undefined) body.append("bodyHtml", input.bodyHtml);
  if (input.category !== undefined) body.append("category", input.category);
  if (image) body.append("image", image);

  return api<PublicNews>(`/news/${id}`, { method: "PATCH", body });
}

export function deleteNews(id: string): Promise<void> {
  return api<void>(`/news/${id}`, { method: "DELETE" });
}

export function newsExcerpt(html: string, max = 200): string {
  const text = html
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();

  if (!text) return "";
  return text.length > max ? `${text.slice(0, max).trimEnd()}…` : text;
}

export function newsPageHref({ page, search, category }: NewsPageLink): string {
  const params = new URLSearchParams();
  if (search) params.set("search", search);
  if (category) params.set("category", category);
  if (page > 1) params.set("page", String(page));

  const query = params.toString();
  return query ? `/noticias?${query}` : "/noticias";
}