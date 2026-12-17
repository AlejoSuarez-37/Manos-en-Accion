import type { ConfigService } from '@nestjs/config';
import type { Repository } from 'typeorm';
import type { SettingsService } from '../settings/settings.service.js';
import { SocialLink } from '../social-links/entities/social-link.entity.js';
import {
  SOCIAL_LINK_SEEDS,
  SocialLinksSeed,
} from './social-links.seed.js';

const link = (overrides: Partial<SocialLink> = {}): SocialLink =>
  ({
    id: '11111111-1111-1111-1111-111111111111',
    position: 1,
    name: 'YouTube',
    url: 'https://www.youtube.com/user/MANOSENACCIONARG',
    icon: 'youtube',
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  }) as SocialLink;

describe('SocialLinksSeed', () => {
  let rows: SocialLink[];
  let marker: string | null;
  let nodeEnv: string;
  let socialLinks: {
    findOneBy: ReturnType<typeof vi.fn>;
    find: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
    save: ReturnType<typeof vi.fn>;
  };
  let settings: {
    get: ReturnType<typeof vi.fn>;
    set: ReturnType<typeof vi.fn>;
  };
  let config: { get: ReturnType<typeof vi.fn> };
  let seed: SocialLinksSeed;

  beforeEach(() => {
    rows = [];
    marker = null;
    nodeEnv = 'production';

    socialLinks = {
      findOneBy: vi.fn(async (where: { icon: string }) =>
        rows.find((row) => row.icon === where.icon) ?? null,
      ),
      find: vi.fn(async () =>
        rows.length > 0
          ? [[...rows].sort((a, b) => b.position - a.position)[0]]
          : [],
      ),
      create: vi.fn((input: Partial<SocialLink>) => input as SocialLink),
      save: vi.fn(async (input: SocialLink) => {
        input.id = `11111111-1111-1111-1111-11111111111${rows.length + 1}`;
        input.createdAt = new Date();
        input.updatedAt = new Date();
        rows.push(input);
        return input;
      }),
    };
    settings = {
      get: vi.fn(async () => marker),
      set: vi.fn(async (_key: string, value: string) => {
        marker = value;
      }),
    };
    config = {
      get: vi.fn((name: string) =>
        name === 'NODE_ENV' ? nodeEnv : undefined,
      ),
    };

    seed = new SocialLinksSeed(
      socialLinks as unknown as Repository<SocialLink>,
      settings as unknown as SettingsService,
      config as unknown as ConfigService,
    );
  });

  it('siembra YouTube, Instagram, X y Facebook en orden', async () => {
    await seed.onModuleInit();

    expect(socialLinks.save).toHaveBeenCalledTimes(4);
    expect(rows.map((row) => row.name)).toEqual([
      'YouTube',
      'Instagram',
      'X',
      'Facebook',
    ]);
    expect(rows.map((row) => row.position)).toEqual([1, 2, 3, 4]);
    expect(rows.map((row) => row.icon)).toEqual([
      'youtube',
      'instagram',
      'x',
      'facebook',
    ]);
    expect(rows.map((row) => row.url)).toEqual(
      SOCIAL_LINK_SEEDS.map((item) => item.url),
    );
    expect(marker).toBe('true');
  });

  it('no duplica redes que ya existen por ícono aunque cambie el nombre', async () => {
    rows = SOCIAL_LINK_SEEDS.map((seedLink, index) =>
      link({
        id: `22222222-2222-2222-2222-22222222222${index + 1}`,
        position: index + 1,
        name: `${seedLink.name} personalizada`,
        url: seedLink.url,
        icon: seedLink.icon,
      }),
    );

    await seed.onModuleInit();

    expect(socialLinks.findOneBy).toHaveBeenCalledWith({ icon: 'youtube' });
    expect(socialLinks.save).not.toHaveBeenCalled();
    expect(marker).toBe('true');
  });

  it('no vuelve a sembrar si el marcador existe aunque se hayan eliminado las redes', async () => {
    marker = 'true';

    await seed.onModuleInit();

    expect(socialLinks.findOneBy).not.toHaveBeenCalled();
    expect(socialLinks.save).not.toHaveBeenCalled();
    expect(settings.set).not.toHaveBeenCalled();
  });

  it('no siembra en el entorno de pruebas', async () => {
    nodeEnv = 'test';

    await seed.onModuleInit();

    expect(socialLinks.findOneBy).not.toHaveBeenCalled();
    expect(socialLinks.save).not.toHaveBeenCalled();
    expect(settings.set).not.toHaveBeenCalled();
  });

  it('no marca la siembra como completa si falla un guardado', async () => {
    socialLinks.save.mockRejectedValueOnce(new Error('DB caída'));

    await seed.onModuleInit();

    expect(socialLinks.save).toHaveBeenCalledTimes(4);
    expect(marker).toBeNull();
  });
});
