import { Injectable, Logger, type OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SettingsService } from '../settings/settings.service.js';
import {
  SocialLink,
  type SocialLinkIcon,
} from '../social-links/entities/social-link.entity.js';

const SEED_MARKER_KEY = 'seeds.socialLinks';

export interface SocialLinkSeed {
  name: string;
  url: string;
  icon: SocialLinkIcon;
}

export const SOCIAL_LINK_SEEDS: readonly SocialLinkSeed[] = [
  {
    name: 'YouTube',
    url: 'https://www.youtube.com/user/MANOSENACCIONARG',
    icon: 'youtube',
  },
  {
    name: 'Instagram',
    url: 'https://www.instagram.com/manosenaccion/',
    icon: 'instagram',
  },
  {
    name: 'X',
    url: 'https://x.com/manosenaccion',
    icon: 'x',
  },
  {
    name: 'Facebook',
    url: 'https://www.facebook.com/manosenaccion/',
    icon: 'facebook',
  },
];

@Injectable()
export class SocialLinksSeed implements OnModuleInit {
  private readonly logger = new Logger(SocialLinksSeed.name);

  constructor(
    @InjectRepository(SocialLink)
    private readonly socialLinks: Repository<SocialLink>,
    private readonly settings: SettingsService,
    private readonly config: ConfigService,
  ) {}

  async onModuleInit(): Promise<void> {
    if (this.config.get<string>('NODE_ENV') === 'test') {
      return;
    }

    if (await this.settings.get(SEED_MARKER_KEY)) {
      return;
    }

    let complete = true;

    for (const seed of SOCIAL_LINK_SEEDS) {
      const created = await this.ensureSocialLink(seed);
      if (!created) {
        complete = false;
      }
    }

    if (complete) {
      await this.settings.set(SEED_MARKER_KEY, 'true');
    }
  }

  private async ensureSocialLink(seed: SocialLinkSeed): Promise<boolean> {
    try {
      const existing = await this.socialLinks.findOneBy({ icon: seed.icon });
      if (existing) {
        return true;
      }

      const last = await this.socialLinks.find({
        order: { position: 'DESC' },
        take: 1,
      });
      const position = (last[0]?.position ?? 0) + 1;

      await this.socialLinks.save(
        this.socialLinks.create({
          position,
          name: seed.name,
          url: seed.url,
          icon: seed.icon,
        }),
      );
      return true;
    } catch (error) {
      this.logger.error(
        `No se pudo sembrar la red social "${seed.name}"`,
        error instanceof Error ? error.stack : String(error),
      );
      return false;
    }
  }
}
