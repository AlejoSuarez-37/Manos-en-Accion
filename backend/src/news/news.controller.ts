import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Put,
  Query,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { CurrentUser, Public } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { ContentPolicy } from '../authorization/content.policy.js';
import {
  createNewsSchema,
  listNewsQuerySchema,
  newsIdParamSchema,
  updateNewsSchema,
  type CreateNewsDto,
  type ListNewsQueryDto,
  type UpdateNewsDto,
} from '../schemas/news.schemas.js';
import {
  ApiCreateNews,
  ApiDeleteNews,
  ApiFindNews,
  ApiFindOneNews,
  ApiPreviewNews,
  ApiUpdateNews,
} from './decorators/news-swagger.decorator.js';
import { NewsService } from './news.service.js';

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

const imageUpload = () =>
  UseInterceptors(
    FileInterceptor('image', {
      limits: { fileSize: MAX_UPLOAD_BYTES, files: 1 },
    }),
  );

@Controller('news')
export class NewsController {
  constructor(private readonly newsService: NewsService) { }

  @Get()
  @Public()
  @ApiFindNews()
  findAll(@Query({ schema: listNewsQuerySchema }) query: ListNewsQueryDto) {
    return this.newsService.findAll(query);
  }

  @Post('preview')
  @HttpCode(200)
  @ApiPreviewNews()
  @Can(ContentPolicy, 'manage')
  preview(@Body({ schema: createNewsSchema }) input: CreateNewsDto) {
    return this.newsService.preview(input);
  }

  @Get(':id')
  @Public()
  @ApiFindOneNews()
  findOne(@Param('id', { schema: newsIdParamSchema }) id: string) {
    return this.newsService.findOne(id);
  }

  @Post()
  @HttpCode(201)
  @imageUpload()
  @ApiCreateNews()
  @Can(ContentPolicy, 'manage')
  create(
    @Body({ schema: createNewsSchema }) input: CreateNewsDto,
    @UploadedFile() file: Express.Multer.File | undefined,
    @CurrentUser('id') authorId: string,
  ) {
    return this.newsService.create(input, file, authorId);
  }

  @Put(':id')
  @imageUpload()
  @ApiUpdateNews('PUT')
  @Can(ContentPolicy, 'manage')
  update(
    @Param('id', { schema: newsIdParamSchema }) id: string,
    @Body({ schema: updateNewsSchema }) input: UpdateNewsDto,
    @UploadedFile() file: Express.Multer.File | undefined,
  ) {
    return this.newsService.update(id, input, file);
  }

  @Patch(':id')
  @imageUpload()
  @ApiUpdateNews('PATCH')
  @Can(ContentPolicy, 'manage')
  updatePartial(
    @Param('id', { schema: newsIdParamSchema }) id: string,
    @Body({ schema: updateNewsSchema }) input: UpdateNewsDto,
    @UploadedFile() file: Express.Multer.File | undefined,
  ) {
    return this.newsService.update(id, input, file);
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiDeleteNews()
  @Can(ContentPolicy, 'manage')
  async remove(
    @Param('id', { schema: newsIdParamSchema }) id: string,
  ): Promise<void> {
    await this.newsService.remove(id);
  }
}
