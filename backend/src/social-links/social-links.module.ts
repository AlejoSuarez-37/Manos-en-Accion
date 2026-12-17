import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SocialLinksSeed } from '../seeds/social-links.seed.js';
import { SettingsModule } from '../settings/settings.module.js';
import { SocialLink } from './entities/social-link.entity.js';
import { SocialLinksController } from './social-links.controller.js';
import { SocialLinksService } from './social-links.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([SocialLink]), SettingsModule],
  controllers: [SocialLinksController],
  providers: [SocialLinksService, SocialLinksSeed],
  exports: [TypeOrmModule, SocialLinksService],
})
export class SocialLinksModule {}
