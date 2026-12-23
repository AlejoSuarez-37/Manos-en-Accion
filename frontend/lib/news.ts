import { api } from "./api";

export type NewsCategory =
  | "Actividades Río Luján"
  | "Actividades Luchetti"
  | "Voluntariado"
  | "Gastronomía con Propósito"
  | "Eventos"
  | "Donaciones"
  | "Peluquería Social";

export const NEWS_CATEGORIES: NewsCategory[] = [
  "Actividades Río Luján",
  "Actividades Luchetti",
  "Voluntariado",
  "Gastronomía con Propósito",
  "Eventos",
  "Donaciones",
  "Peluquería Social",
];

export type NewsTtl = "6_months" | "12_months" | "indefinite";

export const NEWS_TTLS: NewsTtl[] = ["6_months", "12_months", "indefinite"];

export const NEWS_TTL_LABELS: Record<NewsTtl, string> = {
  "6_months": "6 meses",
  "12_months": "12 meses",
  indefinite: "Tiempo indefinido",
};

const TTL_MONTHS: Record<Exclude<NewsTtl, "indefinite">, number> = {
  "6_months": 6,
  "12_months": 12,
};

export function computeNewsExpiresAt(
  ttl: NewsTtl,
  from: Date = new Date(),
): Date | null {
  if (ttl === "indefinite") return null;
  const date = new Date(from);
  date.setMonth(date.getMonth() + TTL_MONTHS[ttl]);
  return date;
}

export interface PublicNews {
  id: string;
  title: string;
  subtitle: string | null;
  bodyHtml: string;
  publishedAt: string;
  category: NewsCategory;
  authorId: string | null;
  imageUrl: string;
  ttl: NewsTtl;
  expiresAt: string | null;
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
  expiresAt: string | null;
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
  ttl: NewsTtl;
}

export type UpdateNewsInput = Partial<NewsInput>;

const newsDateFormatter = new Intl.DateTimeFormat("es-AR", {
  day: "numeric",
  month: "long",
  year: "numeric",
});

export function formatNewsDate(value: string): string {
  const date = new Date(value);

  return Number.isNaN(date.getTime()) ? "" : newsDateFormatter.format(date);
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

export function getNewsById(id: string): Promise<PublicNews> {
  return api<PublicNews>(`/news/${encodeURIComponent(id)}`);
}

export async function getLatestNews(limit = 3): Promise<PublicNewsListItem[]> {
  const { items } = await getNews({ limit });
  return items;
}

export async function getRelatedNews(
  id: string,
  category?: NewsCategory,
  limit = 2,
): Promise<PublicNewsListItem[]> {
  if (category) {
    const { items } = await getNews({ category, limit: limit + 1 });
    const sameCategory = items
      .filter((item) => item.id !== id)
      .slice(0, limit);

    if (sameCategory.length === limit) {
      return sameCategory;
    }

    const fallback = await getNews({ limit: limit + 2 });
    const seen = new Set([id, ...sameCategory.map((item) => item.id)]);
    const extra = fallback.items
      .filter((item) => !seen.has(item.id))
      .slice(0, limit - sameCategory.length);

    return [...sameCategory, ...extra];
  }

  const { items } = await getNews({ limit: limit + 2 });
  return items.filter((item) => item.id !== id).slice(0, limit);
}

export function createNews(input: NewsInput, image: File): Promise<PublicNews> {
  const body = new FormData();
  body.append("title", input.title);
  if (input.subtitle) body.append("subtitle", input.subtitle);
  body.append("bodyHtml", input.bodyHtml);
  body.append("category", input.category);
  body.append("ttl", input.ttl);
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
  if (input.ttl !== undefined) body.append("ttl", input.ttl);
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
