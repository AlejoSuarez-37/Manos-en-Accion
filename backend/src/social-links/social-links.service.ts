import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import type {
  CreateSocialLinkDto,
  UpdateSocialLinkDto,
} from '../schemas/social-links.schemas.js';
import {
  SocialLink,
  type PublicSocialLink,
  type SocialLinkIcon,
} from './entities/social-link.entity.js';

const ICON_LABELS: Record<SocialLinkIcon, string> = {
  youtube: 'YouTube',
  instagram: 'Instagram',
  facebook: 'Facebook',
  x: 'X',
  linkedin: 'LinkedIn',
  tiktok: 'TikTok',
  whatsapp: 'WhatsApp',
  web: 'Sitio web',
  other: 'Otro',
};

const duplicateIconMessage = (icon: SocialLinkIcon): string =>
  `Ya existe una red social con el ícono ${ICON_LABELS[icon]}`;

const isUniqueViolation = (error: unknown): boolean => {
  if (!(error instanceof QueryFailedError)) {
    return false;
  }
  const driverError = error.driverError as
    | { code?: string; errno?: number }
    | undefined;
  return (
    driverError?.code === '23505' ||
    driverError?.code === 'ER_DUP_ENTRY' ||
    driverError?.errno === 1062
  );
};

@Injectable()
export class SocialLinksService {
  constructor(
    @InjectRepository(SocialLink)
    private readonly socialLinks: Repository<SocialLink>,
  ) {}

  async findAll(): Promise<PublicSocialLink[]> {
    const links = await this.socialLinks.find({
      order: { position: 'ASC', createdAt: 'ASC' },
    });
    return links.map((link) => this.toPublic(link));
  }

  async findOne(id: string): Promise<PublicSocialLink> {
    return this.toPublic(await this.findOneEntity(id));
  }

  async create(input: CreateSocialLinkDto): Promise<PublicSocialLink> {
    const icon = input.icon ?? 'other';

    if (icon !== 'other') {
      await this.ensureIconAvailable(icon);
    }

    const last = await this.socialLinks.find({
      order: { position: 'DESC' },
      take: 1,
    });
    const link = this.socialLinks.create({
      position: (last[0]?.position ?? 0) + 1,
      name: input.name,
      url: input.url,
      icon,
    });
    const saved = await this.save(link);
    return this.toPublic(saved);
  }

  async update(
    id: string,
    input: UpdateSocialLinkDto,
  ): Promise<PublicSocialLink> {
    if (Object.keys(input).length === 0) {
      throw new BadRequestException('Debe enviar al menos un campo');
    }

    const link = await this.findOneEntity(id);

    if (input.name !== undefined) {
      link.name = input.name;
    }
    if (input.url !== undefined) {
      link.url = input.url;
    }
    if (input.icon !== undefined) {
      if (input.icon !== link.icon && input.icon !== 'other') {
        await this.ensureIconAvailable(input.icon, id);
      }
      link.icon = input.icon;
    }
    if (input.position !== undefined) {
      link.position = input.position;
    }

    const saved = await this.save(link);
    return this.toPublic(saved);
  }

  async remove(id: string): Promise<void> {
    const link = await this.findOneEntity(id);
    const result = await this.socialLinks.delete({ id });

    if (result.affected === 0) {
      throw new NotFoundException(`Red social ${id} no encontrada`);
    }

    await this.shiftPositionsAfter(link.position);
  }

  private async shiftPositionsAfter(deletedPosition: number): Promise<void> {
    await this.socialLinks
      .createQueryBuilder()
      .update(SocialLink)
      .set({ position: () => 'position - 1' })
      .where('position > :deletedPosition', { deletedPosition })
      .execute();
  }

  private async ensureIconAvailable(
    icon: SocialLinkIcon,
    excludeId?: string,
  ): Promise<void> {
    const existing = await this.socialLinks.findOneBy({ icon });

    if (existing && existing.id !== excludeId) {
      throw new ConflictException(duplicateIconMessage(icon));
    }
  }

  private async save(link: SocialLink): Promise<SocialLink> {
    try {
      return await this.socialLinks.save(link);
    } catch (error) {
      if (isUniqueViolation(error) && link.icon !== 'other') {
        throw new ConflictException(duplicateIconMessage(link.icon));
      }
      throw error;
    }
  }

  private async findOneEntity(id: string): Promise<SocialLink> {
    const link = await this.socialLinks.findOneBy({ id });
    if (!link) {
      throw new NotFoundException(`Red social ${id} no encontrada`);
    }
    return link;
  }

  private toPublic(link: SocialLink): PublicSocialLink {
    return {
      id: link.id,
      position: link.position,
      name: link.name,
      url: link.url,
      icon: link.icon,
    };
  }
}
