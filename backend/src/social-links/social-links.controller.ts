import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { ContentPolicy } from '../authorization/content.policy.js';
import {
  createSocialLinkSchema,
  socialLinkIdParamSchema,
  updateSocialLinkSchema,
  type CreateSocialLinkDto,
  type UpdateSocialLinkDto,
} from '../schemas/social-links.schemas.js';
import {
  ApiCreateSocialLink,
  ApiDeleteSocialLink,
  ApiFindOneSocialLink,
  ApiFindSocialLinks,
  ApiUpdateSocialLink,
} from './decorators/social-links-swagger.decorator.js';
import { SocialLinksService } from './social-links.service.js';

@Controller('social-links')
export class SocialLinksController {
  constructor(private readonly socialLinksService: SocialLinksService) {}

  @Get()
  @Public()
  @ApiFindSocialLinks()
  findAll() {
    return this.socialLinksService.findAll();
  }

  @Get(':id')
  @ApiFindOneSocialLink()
  @Can(ContentPolicy, 'manage')
  findOne(
    @Param('id', { schema: socialLinkIdParamSchema }) id: string,
  ) {
    return this.socialLinksService.findOne(id);
  }

  @Post()
  @HttpCode(201)
  @ApiCreateSocialLink()
  @Can(ContentPolicy, 'manage')
  create(
    @Body({ schema: createSocialLinkSchema }) input: CreateSocialLinkDto,
  ) {
    return this.socialLinksService.create(input);
  }

  @Patch(':id')
  @ApiUpdateSocialLink()
  @Can(ContentPolicy, 'manage')
  update(
    @Param('id', { schema: socialLinkIdParamSchema }) id: string,
    @Body({ schema: updateSocialLinkSchema }) input: UpdateSocialLinkDto,
  ) {
    return this.socialLinksService.update(id, input);
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiDeleteSocialLink()
  @Can(ContentPolicy, 'manage')
  async remove(
    @Param('id', { schema: socialLinkIdParamSchema }) id: string,
  ): Promise<void> {
    await this.socialLinksService.remove(id);
  }
}
