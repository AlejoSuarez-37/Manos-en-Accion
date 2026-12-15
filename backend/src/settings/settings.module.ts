import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AdminSettingsController } from './admin-settings.controller.js';
import { ContactSettingsController } from './contact-settings.controller.js';
import { AppSetting } from './entities/app-setting.entity.js';
import { SettingsController } from './settings.controller.js';
import { SettingsService } from './settings.service.js';
import { SiteSettingsController } from './site-settings.controller.js';

@Module({
    imports: [TypeOrmModule.forFeature([AppSetting])],
    controllers: [
        SettingsController,
        SiteSettingsController,
        ContactSettingsController,
        AdminSettingsController,
    ],
    providers: [SettingsService],
    exports: [SettingsService],
})
export class SettingsModule { }
