import type { NewsService } from './news.service.js';
import { NewsExpirationJob } from './news-expiration.job.js';

describe('NewsExpirationJob', () => {
  let newsService: { purgeExpired: ReturnType<typeof vi.fn> };
  let job: NewsExpirationJob;

  beforeEach(() => {
    newsService = {
      purgeExpired: vi.fn().mockResolvedValue({ detected: 0, deleted: 0, failed: 0 }),
    };
    job = new NewsExpirationJob(newsService as unknown as NewsService);
  });

  it('ejecuta la purga al iniciar el módulo', async () => {
    await job.onModuleInit();

    expect(newsService.purgeExpired).toHaveBeenCalledTimes(1);
  });

  it('ejecuta la purga en la corrida diaria', async () => {
    await job.handleDailyPurge();

    expect(newsService.purgeExpired).toHaveBeenCalledTimes(1);
  });

  it('no propaga el error si la purga falla al iniciar', async () => {
    newsService.purgeExpired.mockRejectedValueOnce(new Error('DB caída'));

    await expect(job.onModuleInit()).resolves.toBeUndefined();
  });
});
