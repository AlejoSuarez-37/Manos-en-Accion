import { ConfigService } from '@nestjs/config';
import { v2 as cloudinary } from 'cloudinary';
import { CloudinaryStorageAdapter } from './cloudinary-storage.adapter.js';
import {
  BANNER_IMAGE_RULE,
  FOCUS_AREA_IMAGE_RULE,
  NEWS_IMAGE_RULE,
  PDF_RULE,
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

  it('sube PDFs con public_id raw que incluye .pdf', async () => {
    const result = {
      public_id: 'workshops/pdfs/programadeltaller-uuid.pdf',
    };
    vi.mocked(cloudinary.uploader.upload).mockResolvedValue(result);
    const file = {
      buffer: Buffer.from('%PDF-1.7\n'),
      originalname: 'Programa del taller.pdf',
    } as Express.Multer.File;

    const uploaded = await adapter.uploadPdf(
      file,
      'application/pdf',
      PDF_RULE,
    );

    expect(cloudinary.uploader.upload).toHaveBeenCalledWith(
      `data:application/pdf;base64,${file.buffer.toString('base64')}`,
      {
        public_id: expect.stringMatching(
          /^workshops\/pdfs\/programadeltaller-[0-9a-f-]{36}\.pdf$/,
        ),
        resource_type: 'raw',
        overwrite: false,
      },
    );
    expect(uploaded).toEqual({
      key: result.public_id,
      url: 'https://cdn.test/clave',
    });
  });

  it('entrega el PDF como adjunto con nombre saneado sin extensión', () => {
    adapter.getPdfUrl(
      'workshops/pdfs/guia-uuid.pdf',
      PDF_RULE,
      'Guía del taller.pdf',
    );

    expect(cloudinary.url).toHaveBeenCalledWith(
      'workshops/pdfs/guia-uuid.pdf',
      {
        secure: true,
        resource_type: 'raw',
        flags: 'attachment:guiadeltaller',
      },
    );

    adapter.getPdfUrl('workshops/pdfs/guia-uuid.pdf', PDF_RULE);

    expect(cloudinary.url).toHaveBeenLastCalledWith(
      'workshops/pdfs/guia-uuid.pdf',
      {
        secure: true,
        resource_type: 'raw',
        flags: 'attachment',
      },
    );
  });
});
