import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { StorageModule } from '../storage/storage.module.js';
import { News } from './entities/news.entity.js';
import { NewsController } from './news.controller.js';
import { NewsExpirationJob } from './news-expiration.job.js';
import { NewsService } from './news.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([News]), StorageModule],
  controllers: [NewsController],
  providers: [NewsService, NewsExpirationJob],
  exports: [NewsService],
})
export class NewsModule {}
