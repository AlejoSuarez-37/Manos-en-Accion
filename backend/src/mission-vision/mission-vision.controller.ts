import {
    Body,
    Controller,
    Delete,
    Get,
    HttpCode,
    Patch,
    Post,
} from '@nestjs/common';
import { CurrentUser, Public } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { ContentPolicy } from '../authorization/content.policy.js';
import {
    createMissionVisionSchema,
    updateMissionVisionSchema,
    type CreateMissionVisionDto,
    type UpdateMissionVisionDto,
} from '../schemas/mission-vision.schemas.js';
import type { User } from '../users/entities/user.entity.js';
import {
    ApiCreateMissionVision,
    ApiDeleteMissionVision,
    ApiGetMissionVision,
    ApiUpdateMissionVision,
} from './decorators/mission-vision-swagger.decorator.js';
import { MissionVisionService } from './mission-vision.service.js';

@Controller('mission-vision')
export class MissionVisionController {
    constructor(private readonly missionVisionService: MissionVisionService) { }

    @Get()
    @Public()
    @ApiGetMissionVision()
    get() {
        return this.missionVisionService.get();
    }

    @Post()
    @HttpCode(201)
    @ApiCreateMissionVision()
    @Can(ContentPolicy, 'manage')
    create(
        @CurrentUser() user: User,
        @Body({ schema: createMissionVisionSchema })
        input: CreateMissionVisionDto,
    ) {
        return this.missionVisionService.create(input, user.id);
    }

    @Patch()
    @ApiUpdateMissionVision()
    @Can(ContentPolicy, 'manage')
    update(
        @CurrentUser() user: User,
        @Body({ schema: updateMissionVisionSchema })
        input: UpdateMissionVisionDto,
    ) {
        return this.missionVisionService.update(input, user.id);
    }

    @Delete()
    @HttpCode(204)
    @ApiDeleteMissionVision()
    @Can(ContentPolicy, 'manage')
    async remove(): Promise<void> {
        await this.missionVisionService.remove();
    }
}
