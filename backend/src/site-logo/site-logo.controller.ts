import {
    Controller,
    Delete,
    Get,
    HttpCode,
    Patch,
    Post,
    UploadedFile,
    UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { CurrentUser, Public } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { ContentPolicy } from '../authorization/content.policy.js';
import type { User } from '../users/entities/user.entity.js';
import {
    ApiCreateSiteLogo,
    ApiDeleteSiteLogo,
    ApiGetSiteLogo,
    ApiUpdateSiteLogo,
} from './decorators/site-logo-swagger.decorator.js';
import { SiteLogoService } from './site-logo.service.js';

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

const imageUpload = () =>
    UseInterceptors(
        FileInterceptor('image', {
            limits: { fileSize: MAX_UPLOAD_BYTES, files: 1 },
        }),
    );

@Controller('site-logo')
export class SiteLogoController {
    constructor(private readonly siteLogoService: SiteLogoService) { }

    @Get()
    @Public()
    @ApiGetSiteLogo()
    get() {
        return this.siteLogoService.get();
    }

    @Post()
    @HttpCode(201)
    @imageUpload()
    @ApiCreateSiteLogo()
    @Can(ContentPolicy, 'manage')
    create(
        @CurrentUser() user: User,
        @UploadedFile() file?: Express.Multer.File,
    ) {
        return this.siteLogoService.create(file, user.id);
    }

    @Patch()
    @imageUpload()
    @ApiUpdateSiteLogo()
    @Can(ContentPolicy, 'manage')
    update(
        @CurrentUser() user: User,
        @UploadedFile() file?: Express.Multer.File,
    ) {
        return this.siteLogoService.update(file, user.id);
    }

    @Delete()
    @HttpCode(204)
    @ApiDeleteSiteLogo()
    @Can(ContentPolicy, 'manage')
    async remove(): Promise<void> {
        await this.siteLogoService.remove();
    }
}
