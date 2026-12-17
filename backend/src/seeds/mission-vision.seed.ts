import { Injectable, Logger, type OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
    MissionVision,
    MISSION_VISION_ID,
} from '../mission-vision/entities/mission-vision.entity.js';
import { SettingsService } from '../settings/settings.service.js';

const SEED_MARKER_KEY = 'seeds.missionVision';

export const DEFAULT_WHO_WE_ARE =
    'Somos una Asoc. Civil Manos en Acción para el Desarrollo Social, integrada por un equipo de profesionales y voluntarios, que trabaja desde 2010 por la inclusión social y el desarrollo humano y comunitario de niños y familias en situación de vulnerabilidad, para fomentar la igualdad de oportunidades.';

export const DEFAULT_MISSION =
    'Es mejorar la calidad de vida de familias en situación de pobreza y vulnerabilidad, brindando herramientas y generando recursos para la equidad de oportunidades.';

export const DEFAULT_VISION =
    'Es lograr que todas las familias puedan desplegar su potencial y constituirse en dueños y protagonistas de su futuro.';

@Injectable()
export class MissionVisionSeed implements OnModuleInit {
    private readonly logger = new Logger(MissionVisionSeed.name);

    constructor(
        @InjectRepository(MissionVision)
        private readonly missionVision: Repository<MissionVision>,
        private readonly settings: SettingsService,
        private readonly config: ConfigService,
    ) { }

    async onModuleInit(): Promise<void> {
        if (this.config.get<string>('NODE_ENV') === 'test') {
            return;
        }

        if (await this.settings.get(SEED_MARKER_KEY)) {
            return;
        }

        try {
            const existing = await this.missionVision.findOneBy({
                id: MISSION_VISION_ID,
            });

            if (!existing) {
                await this.missionVision.save(
                    this.missionVision.create({
                        id: MISSION_VISION_ID,
                        whoWeAre: DEFAULT_WHO_WE_ARE,
                        mission: DEFAULT_MISSION,
                        vision: DEFAULT_VISION,
                        updatedBy: null,
                    }),
                );
            }

            await this.settings.set(SEED_MARKER_KEY, 'true');
        } catch (error) {
            this.logger.error(
                'No se pudo sembrar la información institucional',
                error instanceof Error ? error.stack : String(error),
            );
        }
    }
}
