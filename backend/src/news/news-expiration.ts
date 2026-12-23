import type { NewsTtl } from './entities/news.entity.js';

export const DEFAULT_NEWS_TTL: NewsTtl = '6_months';

const TTL_MONTHS: Record<Exclude<NewsTtl, 'indefinite'>, number> = {
  '6_months': 6,
  '12_months': 12,
};

export function computeNewsExpiration(
  ttl: NewsTtl,
  now: Date = new Date(),
): Date | null {
  if (ttl === 'indefinite') {
    return null;
  }
  const expiresAt = new Date(now);
  expiresAt.setMonth(expiresAt.getMonth() + TTL_MONTHS[ttl]);
  return expiresAt;
}
