export const NEWS_TTL_MONTHS = 6;

export function getNewsExpirationCutoff(now: Date = new Date()): Date {
  const cutoff = new Date(now);
  cutoff.setMonth(cutoff.getMonth() - NEWS_TTL_MONTHS);
  return cutoff;
}
