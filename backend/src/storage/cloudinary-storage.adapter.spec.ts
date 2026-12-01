import { ConfigService } from '@nestjs/config';
import { v2 as cloudinary } from 'cloudinary';
import { CloudinaryStorageAdapter } from './cloudinary-storage.adapter.js';
import {
  BANNER_IMAGE_RULE,
  FOCUS_AREA_IMAGE_RULE,
  NEWS_IMAGE_RULE,
  SPONSOR_IMAGE_RULE,
  TEAM_IMAGE_RULE,
  WORKSHOP_IMAGE_RULE,
} from './image-rules.js';

vi.mock('cloudinary', () => ({
  v2: {
    config: vi.fn(),
    url: vi.fn(() => 'https://cdn.test/clave'),
    uploader: {
      upload: vi.fn(),
      destroy: vi.fn(),
    },
  },
}));

describe('CloudinaryStorageAdapter', () => {
  const config = { get: vi.fn() } as unknown as ConfigService;
  let adapter: CloudinaryStorageAdapter;

  beforeEach(() => {
    vi.clearAllMocks();
    adapter = new CloudinaryStorageAdapter(config);
  });

  it('genera la URL de banner sin resize ni recorte', () => {
    expect(adapter.getUrl('banners/foto.png', BANNER_IMAGE_RULE)).toBe(
      'https://cdn.test/clave',
    );

    expect(cloudinary.url).toHaveBeenCalledWith('banners/foto.png', {
      secure: true,
      resource_type: 'image',
      transformation: [{ quality: 'auto', fetch_format: 'auto' }],
    });
  });

  it.each([
    [
      'equipo',
      TEAM_IMAGE_RULE,
      { width: 1000, height: 1000, crop: 'fill', gravity: 'face' },
    ],
    [
      'patrocinadores',
      SPONSOR_IMAGE_RULE,
      { width: 1000, height: 1000, crop: 'limit' },
    ],
    [
      'noticias',
      NEWS_IMAGE_RULE,
      { width: 1200, height: 630, crop: 'limit' },
    ],
    [
      'talleres',
      WORKSHOP_IMAGE_RULE,
      { width: 1000, height: 1000, crop: undefined },
    ],
    [
      'ejes de acción',
      FOCUS_AREA_IMAGE_RULE,
      { width: 1000, height: 1000, crop: undefined },
    ],
  ])('conserva la transformación de %s', (_modulo, rule, resize) => {
    adapter.getUrl('clave', rule);

    expect(cloudinary.url).toHaveBeenCalledWith('clave', {
      secure: true,
      resource_type: 'image',
      transformation: [resize, { quality: 'auto', fetch_format: 'auto' }],
    });
  });
});
