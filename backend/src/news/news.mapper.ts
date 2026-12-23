import { NEWS_IMAGE_RULE } from '../storage/image-rules.js';
import type { StorageService } from '../storage/storage.service.js';
import { newsExcerpt } from './news-body.js';
import type {
  News,
  PublicNews,
  PublicNewsListItem
} from './entities/news.entity.js';

export const toPublicNews = (
  news: News,
  storage: StorageService,
): PublicNews => ({
  id: news.id,
  title: news.title,
  subtitle: news.subtitle ?? null,
  bodyHtml: news.bodyHtml,
  publishedAt: new Date(news.publishedAt).toISOString(),
  category: news.category,
  authorId: news.author?.id ?? null,
  imageUrl: storage.getUrl(news.imageKey, NEWS_IMAGE_RULE),
  ttl: news.ttl,
  expiresAt: news.expiresAt ? new Date(news.expiresAt).toISOString() : null,
});

export const toPublicNewsListItem = (
  news: News,
  storage: StorageService,
): PublicNewsListItem => ({
  id: news.id,
  title: news.title,
  subtitle: news.subtitle ?? null,
  excerpt: newsExcerpt(news.bodyHtml),
  publishedAt: new Date(news.publishedAt).toISOString(),
  category: news.category,
  authorId: news.author?.id ?? null,
  imageUrl: storage.getUrl(news.imageKey, NEWS_IMAGE_RULE),
  expiresAt: news.expiresAt ? new Date(news.expiresAt).toISOString() : null,
});
