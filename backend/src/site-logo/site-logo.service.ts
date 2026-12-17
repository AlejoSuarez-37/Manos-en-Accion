import {
    BadRequestException,
    ConflictException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SITE_LOGO_IMAGE_RULE } from '../storage/image-rules.js';
import { StorageService } from '../storage/storage.service.js';
import {
    SITE_LOGO_ID,
    SiteLogo,
    type PublicSiteLogo,
} from './entities/site-logo.entity.js';

const NOT_FOUND_MESSAGE = 'El logo del sitio todavía no fue cargado';
const CONFLICT_MESSAGE = 'El logo del sitio ya fue cargado';
const MISSING_IMAGE_MESSAGE =
    'Debe adjuntar la imagen en el campo "image"';

@Injectable()
export class SiteLogoService {
    constructor(
        @InjectRepository(SiteLogo)
        private readonly siteLogo: Repository<SiteLogo>,
        private readonly storage: StorageService,
    ) { }

    async get(): Promise<PublicSiteLogo> {
        const entity = await this.siteLogo.findOneBy({ id: SITE_LOGO_ID });

        return entity
            ? this.toPublic(entity)
            : { imageUrl: null, updatedAt: null };
    }

    async create(
        file?: Express.Multer.File,
        updatedBy: string | null = null,
    ): Promise<PublicSiteLogo> {
        const existing = await this.siteLogo.findOneBy({ id: SITE_LOGO_ID });
        if (existing) {
            throw new ConflictException(CONFLICT_MESSAGE);
        }

        const image = await this.storage.uploadImage(
            file,
            SITE_LOGO_IMAGE_RULE,
        );
        const entity = this.siteLogo.create({
            id: SITE_LOGO_ID,
            imageKey: image.key,
            updatedBy,
        });

        try {
            return this.toPublic(await this.siteLogo.save(entity));
        } catch (error) {
            await this.storage.delete(image.key);
            throw error;
        }
    }

    async update(
        file?: Express.Multer.File,
        updatedBy: string | null = null,
    ): Promise<PublicSiteLogo> {
        if (!file) {
            throw new BadRequestException(MISSING_IMAGE_MESSAGE);
        }

        const entity = await this.findOneEntity();
        const previousKey = entity.imageKey;
        const image = await this.storage.uploadImage(
            file,
            SITE_LOGO_IMAGE_RULE,
        );

        try {
            await this.storage.deleteRequired(previousKey);
            entity.imageKey = image.key;
            entity.updatedBy = updatedBy;

            return this.toPublic(await this.siteLogo.save(entity));
        } catch (error) {
            await this.storage.delete(image.key);
            throw error;
        }
    }

    async remove(): Promise<void> {
        const entity = await this.findOneEntity();
        await this.storage.deleteRequired(entity.imageKey);
        const result = await this.siteLogo.delete({ id: SITE_LOGO_ID });

        if (result.affected === 0) {
            throw new NotFoundException(NOT_FOUND_MESSAGE);
        }
    }

    private async findOneEntity(): Promise<SiteLogo> {
        const entity = await this.siteLogo.findOneBy({ id: SITE_LOGO_ID });
        if (!entity) {
            throw new NotFoundException(NOT_FOUND_MESSAGE);
        }
        return entity;
    }

    private toPublic(entity: SiteLogo): PublicSiteLogo {
        return {
            imageUrl: this.storage.getUrl(
                entity.imageKey,
                SITE_LOGO_IMAGE_RULE,
            ),
            updatedAt: entity.updatedAt.toISOString(),
        };
    }
}
