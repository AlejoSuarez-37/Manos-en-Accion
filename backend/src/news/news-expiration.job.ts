import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { NewsService } from './news.service.js';

@Injectable()
export class NewsExpirationJob implements OnModuleInit {
  private readonly logger = new Logger(NewsExpirationJob.name);

  constructor(private readonly newsService: NewsService) {}

  async onModuleInit(): Promise<void> {
    await this.runPurge('startup');
  }

  @Cron(CronExpression.EVERY_DAY_AT_3AM)
  async handleDailyPurge(): Promise<void> {
    await this.runPurge('daily-cron');
  }

  private async runPurge(trigger: 'startup' | 'daily-cron'): Promise<void> {
    this.logger.log(`Iniciando purga de noticias vencidas (${trigger})`);

    try {
      await this.newsService.purgeExpired();
    } catch (error) {
      this.logger.error(
        `Falló la purga de noticias vencidas (${trigger})`,
        error instanceof Error ? error.stack : String(error),
      );
    }
  }
}
