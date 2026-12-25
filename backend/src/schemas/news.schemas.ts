import { z } from 'zod';
import { newsCategories, newsTtls } from '../news/entities/news.entity.js';

const titleSchema = z.string().trim().min(1).max(200);
const ttlSchema = z.enum(newsTtls);
const subtitleSchema = z.preprocess(
  (value) => (typeof value === 'string' && value.trim() === '' ? null : value),
  z.string().trim().min(1).max(300).nullable().optional(),
);
const bodyHtmlSchema = z.string().trim().min(1).max(50_000);
const categorySchema = z.enum(newsCategories);
const searchSchema = z.preprocess(
  (value) =>
    typeof value === 'string' && value.trim() === '' ? undefined : value,
  z.string().trim().min(1).max(100).optional(),
);

export const createNewsSchema = z.object({
  title: titleSchema,
  subtitle: subtitleSchema,
  bodyHtml: bodyHtmlSchema,
  category: categorySchema,
  ttl: ttlSchema.optional(),
});

export const updateNewsSchema = z
  .object({
    title: titleSchema.optional(),
    subtitle: subtitleSchema,
    bodyHtml: bodyHtmlSchema.optional(),
    category: categorySchema.optional(),
    ttl: ttlSchema.optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: 'Debe enviar al menos un campo',
  });

export const listNewsQuerySchema = z.object({
  category: categorySchema.optional(),
  search: searchSchema,
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(20).optional(),
});

export const newsIdParamSchema = z.uuid();

export type CreateNewsDto = z.infer<typeof createNewsSchema>;
export type UpdateNewsDto = z.infer<typeof updateNewsSchema>;
export type ListNewsQueryDto = z.infer<typeof listNewsQuerySchema>;
