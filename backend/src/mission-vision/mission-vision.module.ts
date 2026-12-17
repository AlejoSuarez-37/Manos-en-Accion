import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MissionVisionSeed } from '../seeds/mission-vision.seed.js';
import { SettingsModule } from '../settings/settings.module.js';
import { MissionVision } from './entities/mission-vision.entity.js';
import { MissionVisionController } from './mission-vision.controller.js';
import { MissionVisionService } from './mission-vision.service.js';

@Module({
    imports: [TypeOrmModule.forFeature([MissionVision]), SettingsModule],
    controllers: [MissionVisionController],
    providers: [MissionVisionService, MissionVisionSeed],
    exports: [MissionVisionService],
})
export class MissionVisionModule { }
