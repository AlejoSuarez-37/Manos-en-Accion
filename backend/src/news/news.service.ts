import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ILike, LessThanOrEqual, Repository } from 'typeorm';
import type {
  CreateNewsDto,
  ListNewsQueryDto,
  UpdateNewsDto
} from '../schemas/news.schemas.js';
import { NEWS_IMAGE_RULE } from '../storage/image-rules.js';
import { StorageService } from '../storage/storage.service.js';
import type { User } from '../users/entities/user.entity.js';
import {
  News,
  type NewsCategory,
  type NewsTtl,
  type PaginatedNews,
  type PublicNews,
} from './entities/news.entity.js';
import {
  hasNewsBodyContent,
  sanitizeNewsBody
} from './news-body.js';
import {
  computeNewsExpiration,
  DEFAULT_NEWS_TTL,
} from './news-expiration.js';
import {
  toPublicNews,
  toPublicNewsListItem
} from './news.mapper.js';

export interface NewsPreview {
  title: string;
  subtitle: string | null;
  bodyHtml: string;
  publishedAt: string;
  category: NewsCategory;
  ttl: NewsTtl;
  expiresAt: string | null;
}

@Injectable()
export class NewsService {
  private readonly logger = new Logger(NewsService.name);

  constructor(
    @InjectRepository(News)
    private readonly news: Repository<News>,
    private readonly storage: StorageService,
  ) { }

  preview(input: CreateNewsDto): NewsPreview {
    const ttl = input.ttl ?? DEFAULT_NEWS_TTL;
    return {
      title: input.title,
      subtitle: this.normalizeSubtitle(input.subtitle),
      bodyHtml: this.cleanBody(input.bodyHtml),
      publishedAt: new Date().toISOString(),
      category: input.category,
      ttl,
      expiresAt: toIsoOrNull(computeNewsExpiration(ttl)),
    };
  }

  async findAll(query: ListNewsQueryDto = {}): Promise<PaginatedNews> {
    const { category, search, page = 1, limit = 10 } = query;
    const term = search?.trim();
    const pattern = term ? `%${this.escapeLike(term)}%` : undefined;

    const scope = category ? { category } : {};
    const where = pattern
      ? [
        { ...scope, title: ILike(pattern) },
        { ...scope, subtitle: ILike(pattern) },
      ]
      : category
        ? scope
        : undefined;

    const [items, total] = await this.news.findAndCount({
      ...(where ? { where } : {}),
      relations: { author: true },
      order: { publishedAt: 'DESC', id: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });

    return {
      items: items.map((item) => toPublicNewsListItem(item, this.storage)),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findOne(id: string): Promise<PublicNews> {
    return toPublicNews(await this.findOneEntity(id), this.storage);
  }

  async create(
    input: CreateNewsDto,
    imageFile?: Express.Multer.File,
    authorId?: string,
  ): Promise<PublicNews> {
    const bodyHtml = this.cleanBody(input.bodyHtml);
    const image = await this.storage.uploadImage(imageFile, NEWS_IMAGE_RULE);
    const ttl = input.ttl ?? DEFAULT_NEWS_TTL;
    const news = this.news.create({
      title: input.title,
      subtitle: this.normalizeSubtitle(input.subtitle),
      bodyHtml,
      publishedAt: new Date(),
      category: input.category,
      imageKey: image.key,
      ttl,
      expiresAt: computeNewsExpiration(ttl),
      author: authorId ? ({ id: authorId } as User) : null,
    });

    let saved: News;
    try {
      saved = await this.news.save(news);
    } catch (error) {
      await this.storage.delete(image.key);
      throw error;
    }

    return toPublicNews(saved, this.storage);
  }

  async update(
    id: string,
    input: UpdateNewsDto,
    imageFile?: Express.Multer.File,
  ): Promise<PublicNews> {
    const news = await this.findOneEntity(id);
    const previousKey = news.imageKey;
    const image = imageFile
      ? await this.storage.uploadImage(imageFile, NEWS_IMAGE_RULE)
      : undefined;

    if (input.title !== undefined) {
      news.title = input.title;
    }
    if (input.subtitle !== undefined) {
      news.subtitle = this.normalizeSubtitle(input.subtitle);
    }
    if (input.bodyHtml !== undefined) {
      news.bodyHtml = this.cleanBody(input.bodyHtml);
    }
    if (input.category !== undefined) {
      news.category = input.category;
    }
    if (input.ttl !== undefined && input.ttl !== news.ttl) {
      news.ttl = input.ttl;
      news.expiresAt = computeNewsExpiration(input.ttl);
    }
    if (image) {
      news.imageKey = image.key;
    }

    let saved: News;
    try {
      saved = await this.news.save(news);
    } catch (error) {
      if (image) {
        await this.storage.delete(image.key);
      }
      throw error;
    }

    if (image) {
      await this.storage.delete(previousKey);
    }

    return toPublicNews(saved, this.storage);
  }

  async remove(id: string): Promise<void> {
    const news = await this.findOneEntity(id);
    const deleted = await this.deleteStoredNews(news.id, news.imageKey);
    if (!deleted) {
      throw new NotFoundException(`Noticia ${id} no encontrada`);
    }
  }

  async purgeExpired(now: Date = new Date()): Promise<{
    detected: number;
    deleted: number;
    failed: number;
  }> {
    const expired = await this.news.find({
      where: { expiresAt: LessThanOrEqual(now) },
      select: { id: true, imageKey: true, expiresAt: true },
    });

    let deleted = 0;
    let failed = 0;

    for (const item of expired) {
      try {
        const wasDeleted = await this.deleteStoredNews(item.id, item.imageKey);
        if (wasDeleted) {
          deleted += 1;
        } else {
          this.logger.warn(
            `Noticia vencida ${item.id} ya no existía al momento de purgarla`,
          );
        }
      } catch (error) {
        failed += 1;
        this.logger.error(
          `No se pudo purgar la noticia ${item.id} (imageKey=${item.imageKey})`,
          error instanceof Error ? error.stack : String(error),
        );
      }
    }

    this.logger.log(
      `Purga de noticias vencidas: detectadas=${expired.length}, eliminadas=${deleted}, fallidas=${failed}`,
    );

    return { detected: expired.length, deleted, failed };
  }

  private async deleteStoredNews(id: string, imageKey: string): Promise<boolean> {
    await this.storage.deleteRequired(imageKey);
    const result = await this.news.delete({ id });
    return (result.affected ?? 0) > 0;
  }

  private normalizeSubtitle(value?: string | null): string | null {
    return typeof value === 'string' && value.trim() !== ''
      ? value.trim()
      : null;
  }

  private cleanBody(html: string): string {
    const bodyHtml = sanitizeNewsBody(html);
    if (!hasNewsBodyContent(bodyHtml)) {
      throw new BadRequestException(
        'El cuerpo de la noticia no puede estar vacío',
      );
    }
    return bodyHtml;
  }

  private escapeLike(value: string): string {
    return value.replace(/[\\%_]/g, (char) => `\\${char}`);
  }

  private async findOneEntity(id: string): Promise<News> {
    const news = await this.news.findOne({
      where: { id },
      relations: { author: true },
    });
    if (!news) {
      throw new NotFoundException(`Noticia ${id} no encontrada`);
    }
    return news;
  }
}

function toIsoOrNull(value: Date | null): string | null {
  return value ? new Date(value).toISOString() : null;
}
