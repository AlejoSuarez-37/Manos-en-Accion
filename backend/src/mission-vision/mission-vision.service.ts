import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type {
    CreateMissionVisionDto,
    UpdateMissionVisionDto,
} from '../schemas/mission-vision.schemas.js';
import {
    MissionVision,
    MISSION_VISION_ID,
    type PublicMissionVision,
} from './entities/mission-vision.entity.js';

const NOT_FOUND_MESSAGE =
    'La información institucional todavía no fue cargada';

@Injectable()
export class MissionVisionService {
    constructor(
        @InjectRepository(MissionVision)
        private readonly missionVision: Repository<MissionVision>,
    ) { }

    async get(): Promise<PublicMissionVision> {
        const entity = await this.missionVision.findOneBy({
            id: MISSION_VISION_ID,
        });

        return entity
            ? this.toPublic(entity)
            : { whoWeAre: null, mission: null, vision: null, updatedAt: null };
    }

    async create(
        input: CreateMissionVisionDto,
        updatedBy: string | null,
    ): Promise<PublicMissionVision> {
        const existing = await this.missionVision.findOneBy({
            id: MISSION_VISION_ID,
        });
        if (existing) {
            throw new ConflictException(
                'La información institucional ya fue cargada',
            );
        }

        const entity = this.missionVision.create({
            id: MISSION_VISION_ID,
            whoWeAre: input.whoWeAre,
            mission: input.mission,
            vision: input.vision,
            updatedBy,
        });

        return this.toPublic(await this.missionVision.save(entity));
    }

    async update(
        input: UpdateMissionVisionDto,
        updatedBy: string | null,
    ): Promise<PublicMissionVision> {
        const entity = await this.missionVision.findOneBy({
            id: MISSION_VISION_ID,
        });
        if (!entity) {
            throw new NotFoundException(NOT_FOUND_MESSAGE);
        }

        if (input.whoWeAre !== undefined) {
            entity.whoWeAre = input.whoWeAre;
        }
        if (input.mission !== undefined) {
            entity.mission = input.mission;
        }
        if (input.vision !== undefined) {
            entity.vision = input.vision;
        }
        entity.updatedBy = updatedBy;

        return this.toPublic(await this.missionVision.save(entity));
    }

    async remove(): Promise<void> {
        const result = await this.missionVision.delete({
            id: MISSION_VISION_ID,
        });

        if (result.affected === 0) {
            throw new NotFoundException(NOT_FOUND_MESSAGE);
        }
    }

    private toPublic(entity: MissionVision): PublicMissionVision {
        return {
            whoWeAre: entity.whoWeAre,
            mission: entity.mission,
            vision: entity.vision,
            updatedAt: entity.updatedAt.toISOString(),
        };
    }
}
