import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { StorageModule } from '../storage/storage.module.js';
import { SiteLogo } from './entities/site-logo.entity.js';
import { SiteLogoController } from './site-logo.controller.js';
import { SiteLogoService } from './site-logo.service.js';

@Module({
    imports: [TypeOrmModule.forFeature([SiteLogo]), StorageModule],
    controllers: [SiteLogoController],
    providers: [SiteLogoService],
    exports: [SiteLogoService],
})
export class SiteLogoModule { }
