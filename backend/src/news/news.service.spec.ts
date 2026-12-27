import { BadRequestException, NotFoundException } from '@nestjs/common';
import { ILike, LessThanOrEqual, Repository } from 'typeorm';
import {
  createNewsSchema,
  listNewsQuerySchema,
  updateNewsSchema,
} from '../schemas/news.schemas.js';
import { NEWS_IMAGE_RULE } from '../storage/image-rules.js';
import type { StorageService } from '../storage/storage.service.js';
import type { User } from '../users/entities/user.entity.js';
import { News } from './entities/news.entity.js';
import { hasNewsBodyContent, sanitizeNewsBody } from './news-body.js';
import { toPublicNews, toPublicNewsListItem } from './news.mapper.js';
import { NewsService } from './news.service.js';

const idNoticia = '11111111-1111-1111-1111-111111111111';
const PNG = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
]);

const imagen = () =>
  ({
    buffer: PNG,
    size: PNG.length,
    originalname: 'noticia.png',
  }) as unknown as Express.Multer.File;

const crear = () => ({
  title: 'Título',
  subtitle: undefined,
  bodyHtml: '<p>Cuerpo</p>',
  category: 'Eventos' as const,
});

const noticia = (overrides: Partial<News> = {}): News =>
  ({
    id: idNoticia,
    title: 'Título',
    subtitle: null,
    bodyHtml: '<p>Cuerpo</p>',
    publishedAt: new Date('2026-11-28T10:00:00.000Z'),
    category: 'Eventos',
    author: { id: 'autor-1' } as unknown as User,
    imageKey: 'news/anterior.png',
    ttl: '6_months',
    expiresAt: new Date('2027-05-28T10:00:00.000Z'),
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  }) as unknown as News;

describe('NewsService', () => {
  let newsRepo: {
    create: ReturnType<typeof vi.fn>;
    save: ReturnType<typeof vi.fn>;
    findAndCount: ReturnType<typeof vi.fn>;
    find: ReturnType<typeof vi.fn>;
    findOne: ReturnType<typeof vi.fn>;
    delete: ReturnType<typeof vi.fn>;
  };
  let storage: {
    uploadImage: ReturnType<typeof vi.fn>;
    delete: ReturnType<typeof vi.fn>;
    deleteRequired: ReturnType<typeof vi.fn>;
    getUrl: ReturnType<typeof vi.fn>;
  };
  let service: NewsService;

  beforeEach(() => {
    newsRepo = {
      create: vi.fn((input) => input),
      save: vi.fn(async (input) => input),
      findAndCount: vi.fn().mockResolvedValue([[], 0]),
      find: vi.fn().mockResolvedValue([]),
      findOne: vi.fn().mockResolvedValue(null),
      delete: vi.fn().mockResolvedValue({ affected: 1 }),
    };
    storage = {
      uploadImage: vi
        .fn()
        .mockResolvedValue({ key: 'news/nueva.png', url: 'https://cdn/nueva' }),
      delete: vi.fn().mockResolvedValue(undefined),
      deleteRequired: vi.fn().mockResolvedValue(undefined),
      getUrl: vi.fn((key: string) => `https://cdn/${key}`),
    };
    service = new NewsService(
      newsRepo as unknown as Repository<News>,
      storage as unknown as StorageService,
    );
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('sanitiza el cuerpo, sube la imagen y guarda solo la clave y el autor', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-28T10:00:00.000Z'));

    const result = await service.create(
      { ...crear(), bodyHtml: '<p>Hola<script>alert(1)</script></p>' },
      imagen(),
      'autor-1',
    );

    expect(storage.uploadImage).toHaveBeenCalledWith(
      expect.anything(),
      NEWS_IMAGE_RULE,
    );
    expect(newsRepo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Título',
        bodyHtml: '<p>Hola</p>',
        imageKey: 'news/nueva.png',
        author: { id: 'autor-1' },
        ttl: '6_months',
        expiresAt: new Date('2027-05-28T10:00:00.000Z'),
      }),
    );
    expect(result).toMatchObject({
      bodyHtml: '<p>Hola</p>',
      imageUrl: 'https://cdn/news/nueva.png',
      authorId: 'autor-1',
      publishedAt: '2026-11-28T10:00:00.000Z',
      ttl: '6_months',
      expiresAt: '2027-05-28T10:00:00.000Z',
    });
    expect(result).not.toHaveProperty('imageKey');
  });

  it('crea con ttl de 12 meses calculando la caducidad correspondiente', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-28T10:00:00.000Z'));

    const result = await service.create(
      { ...crear(), ttl: '12_months' },
      imagen(),
    );

    expect(newsRepo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        ttl: '12_months',
        expiresAt: new Date('2027-11-28T10:00:00.000Z'),
      }),
    );
    expect(result.expiresAt).toBe('2027-11-28T10:00:00.000Z');
  });

  it('crea con ttl indefinido dejando la caducidad en null', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-28T10:00:00.000Z'));

    const result = await service.create(
      { ...crear(), ttl: 'indefinite' },
      imagen(),
    );

    expect(newsRepo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        ttl: 'indefinite',
        expiresAt: null,
      }),
    );
    expect(result.expiresAt).toBeNull();
  });

  it('previsualiza normalizando el contenido sin persistir ni subir imágenes', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-28T10:00:00.000Z'));

    const result = service.preview({
      ...crear(),
      subtitle: '  ',
      bodyHtml: '<p>Hola<script>alert(1)</script></p>',
    });

    expect(result).toEqual({
      title: 'Título',
      subtitle: null,
      bodyHtml: '<p>Hola</p>',
      publishedAt: '2026-11-28T10:00:00.000Z',
      category: 'Eventos',
      ttl: '6_months',
      expiresAt: '2027-05-28T10:00:00.000Z',
    });
    expect(storage.uploadImage).not.toHaveBeenCalled();
    expect(newsRepo.save).not.toHaveBeenCalled();
  });

  it('rechaza un cuerpo que queda vacío después de sanitizar sin subir imagen', async () => {
    await expect(
      service.create(
        { ...crear(), bodyHtml: '<script>alert(1)</script>' },
        imagen(),
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(storage.uploadImage).not.toHaveBeenCalled();
  });

  it('rechaza el alta sin imagen y no persiste', async () => {
    storage.uploadImage.mockRejectedValueOnce(
      new BadRequestException('Debe adjuntar la imagen'),
    );

    await expect(service.create(crear())).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(newsRepo.save).not.toHaveBeenCalled();
  });

  it('borra la imagen subida si falla el guardado', async () => {
    newsRepo.save.mockRejectedValueOnce(new Error('BD caída'));

    await expect(service.create(crear(), imagen())).rejects.toThrow('BD caída');
    expect(storage.delete).toHaveBeenCalledWith('news/nueva.png');
  });

  it('lista filtrando por categoría y ordenado por fecha de publicación', async () => {
    newsRepo.findAndCount.mockResolvedValueOnce([
      [noticia({ category: 'Gastronomía con Propósito', imageKey: 'news/proyecto.png' })],
      1,
    ]);

    const result = await service.findAll({ category: 'Gastronomía con Propósito' });

    expect(newsRepo.findAndCount).toHaveBeenCalledWith({
      where: { category: 'Gastronomía con Propósito' },
      relations: { author: true },
      order: { publishedAt: 'DESC', id: 'DESC' },
      skip: 0,
      take: 10,
    });
    expect(result.items[0]).toMatchObject({
      category: 'Gastronomía con Propósito',
      imageUrl: 'https://cdn/news/proyecto.png',
    });
    expect(result.items[0]).not.toHaveProperty('bodyHtml');
    expect(result.items[0]).toHaveProperty('excerpt');
  });

  it('lista sin filtro con paginación por defecto', async () => {
    const result = await service.findAll();

    expect(newsRepo.findAndCount).toHaveBeenCalledWith({
      relations: { author: true },
      order: { publishedAt: 'DESC', id: 'DESC' },
      skip: 0,
      take: 10,
    });
    expect(result).toEqual({
      items: [],
      total: 0,
      page: 1,
      limit: 10,
      totalPages: 0,
    });
  });

  it('busca por título o subtítulo con coincidencia parcial', async () => {
    newsRepo.findAndCount.mockResolvedValueOnce([
      [noticia({ title: 'Taller de huerta' })],
      1,
    ]);

    const result = await service.findAll({ search: 'huerta' });

    expect(newsRepo.findAndCount).toHaveBeenCalledWith({
      where: [
        { title: ILike('%huerta%') },
        { subtitle: ILike('%huerta%') },
      ],
      relations: { author: true },
      order: { publishedAt: 'DESC', id: 'DESC' },
      skip: 0,
      take: 10,
    });
    expect(result.items[0].title).toBe('Taller de huerta');
  });

  it('combina búsqueda y categoría en todas las condiciones', async () => {
    await service.findAll({ search: 'huerta', category: 'Gastronomía con Propósito' });

    expect(newsRepo.findAndCount).toHaveBeenCalledWith({
      where: [
        { category: 'Gastronomía con Propósito', title: ILike('%huerta%') },
        { category: 'Gastronomía con Propósito', subtitle: ILike('%huerta%') },
      ],
      relations: { author: true },
      order: { publishedAt: 'DESC', id: 'DESC' },
      skip: 0,
      take: 10,
    });
  });

  it('escapa los comodines del término de búsqueda', async () => {
    await service.findAll({ search: '50%_off' });

    expect(newsRepo.findAndCount).toHaveBeenCalledWith(
      expect.objectContaining({
        where: [
          { title: ILike('%50\\%\\_off%') },
          { subtitle: ILike('%50\\%\\_off%') },
        ],
      }),
    );
  });

  it('calcula skip, take y totalPages según page y limit', async () => {
    newsRepo.findAndCount.mockResolvedValueOnce([[noticia()], 25]);

    const result = await service.findAll({ page: 3, limit: 10 });

    expect(newsRepo.findAndCount).toHaveBeenCalledWith(
      expect.objectContaining({ skip: 20, take: 10 }),
    );
    expect(result).toMatchObject({
      total: 25,
      page: 3,
      limit: 10,
      totalPages: 3,
    });
  });

  it('lanza 404 al buscar una noticia inexistente', async () => {
    newsRepo.findOne.mockResolvedValueOnce(null);

    await expect(service.findOne(idNoticia)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('actualiza campos sin tocar la imagen cuando no viene archivo', async () => {
    newsRepo.findOne.mockResolvedValueOnce(noticia());

    await service.update(idNoticia, {
      title: 'Nuevo título',
      subtitle: '',
      category: 'Gastronomía con Propósito',
    });

    expect(storage.uploadImage).not.toHaveBeenCalled();
    expect(storage.delete).not.toHaveBeenCalled();
    expect(newsRepo.save).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Nuevo título',
        subtitle: null,
        category: 'Gastronomía con Propósito',
        imageKey: 'news/anterior.png',
        publishedAt: new Date('2026-11-28T10:00:00.000Z'),
      }),
    );
  });

  it('reemplaza la imagen y purga la anterior solo después de guardar', async () => {
    newsRepo.findOne.mockResolvedValueOnce(noticia());

    await service.update(idNoticia, { title: 'Cambio' }, imagen());

    expect(newsRepo.save).toHaveBeenCalledWith(
      expect.objectContaining({ imageKey: 'news/nueva.png', title: 'Cambio' }),
    );
    expect(storage.delete).toHaveBeenCalledWith('news/anterior.png');
    expect(storage.deleteRequired).not.toHaveBeenCalled();
  });

  it('si falla el guardado al editar, descarta la imagen nueva y conserva la anterior', async () => {
    newsRepo.findOne.mockResolvedValueOnce(noticia());
    newsRepo.save.mockRejectedValueOnce(new Error('BD caída'));

    await expect(
      service.update(idNoticia, { title: 'Cambio' }, imagen()),
    ).rejects.toThrow('BD caída');
    expect(storage.delete).toHaveBeenCalledWith('news/nueva.png');
    expect(storage.delete).not.toHaveBeenCalledWith('news/anterior.png');
  });

  it('reinicia el timer de caducidad cuando cambia el ttl', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-01T10:00:00.000Z'));
    newsRepo.findOne.mockResolvedValueOnce(noticia());

    await service.update(idNoticia, { ttl: '12_months' });

    expect(newsRepo.save).toHaveBeenCalledWith(
      expect.objectContaining({
        ttl: '12_months',
        expiresAt: new Date('2027-12-01T10:00:00.000Z'),
      }),
    );
  });

  it('reinicia el timer a null cuando pasa a indefinido', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-01T10:00:00.000Z'));
    newsRepo.findOne.mockResolvedValueOnce(noticia());

    await service.update(idNoticia, { ttl: 'indefinite' });

    expect(newsRepo.save).toHaveBeenCalledWith(
      expect.objectContaining({ ttl: 'indefinite', expiresAt: null }),
    );
  });

  it('conserva la caducidad cuando el ttl no cambia', async () => {
    newsRepo.findOne.mockResolvedValueOnce(noticia());

    await service.update(idNoticia, { title: 'Solo título', ttl: '6_months' });

    expect(newsRepo.save).toHaveBeenCalledWith(
      expect.objectContaining({
        ttl: '6_months',
        expiresAt: new Date('2027-05-28T10:00:00.000Z'),
      }),
    );
  });

  it('purga la imagen antes de eliminar la noticia', async () => {
    newsRepo.findOne.mockResolvedValueOnce(noticia());

    await service.remove(idNoticia);

    expect(storage.deleteRequired).toHaveBeenCalledWith('news/anterior.png');
    expect(newsRepo.delete).toHaveBeenCalledWith({ id: idNoticia });
  });
  it('no borra la fila si falla la purga en Cloudinary', async () => {
    newsRepo.findOne.mockResolvedValueOnce(noticia());
    storage.deleteRequired.mockRejectedValueOnce(new Error('Cloudinary caído'));

    await expect(service.remove(idNoticia)).rejects.toThrow('Cloudinary caído');
    expect(newsRepo.delete).not.toHaveBeenCalled();
  });

  it('purga noticias vencidas eliminando imagen y fila', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-16T10:00:00.000Z'));
    newsRepo.find.mockResolvedValueOnce([
      {
        id: 'old-1',
        imageKey: 'news/old-1.png',
        expiresAt: new Date('2026-01-01T00:00:00.000Z'),
      },
      {
        id: 'old-2',
        imageKey: 'news/old-2.png',
        expiresAt: new Date('2026-06-10T00:00:00.000Z'),
      },
    ]);

    const result = await service.purgeExpired();

    expect(newsRepo.find).toHaveBeenCalledWith({
      where: {
        expiresAt: LessThanOrEqual(new Date('2026-12-16T10:00:00.000Z')),
      },
      select: { id: true, imageKey: true, expiresAt: true },
    });
    expect(storage.deleteRequired).toHaveBeenCalledTimes(2);
    expect(storage.deleteRequired).toHaveBeenNthCalledWith(1, 'news/old-1.png');
    expect(storage.deleteRequired).toHaveBeenNthCalledWith(2, 'news/old-2.png');
    expect(newsRepo.delete).toHaveBeenCalledTimes(2);
    expect(newsRepo.delete).toHaveBeenNthCalledWith(1, { id: 'old-1' });
    expect(newsRepo.delete).toHaveBeenNthCalledWith(2, { id: 'old-2' });
    expect(result).toEqual({ detected: 2, deleted: 2, failed: 0 });
  });

  it('no elimina nada cuando no hay noticias vencidas', async () => {
    newsRepo.find.mockResolvedValueOnce([]);

    const result = await service.purgeExpired(new Date('2026-12-16T10:00:00.000Z'));

    expect(storage.deleteRequired).not.toHaveBeenCalled();
    expect(newsRepo.delete).not.toHaveBeenCalled();
    expect(result).toEqual({ detected: 0, deleted: 0, failed: 0 });
  });

  it('si falla Cloudinary al purgar una noticia, no borra su fila y continúa con las demás', async () => {
    newsRepo.find.mockResolvedValueOnce([
      {
        id: 'old-1',
        imageKey: 'news/old-1.png',
        expiresAt: new Date('2026-01-01T00:00:00.000Z'),
      },
      {
        id: 'old-2',
        imageKey: 'news/old-2.png',
        expiresAt: new Date('2026-01-02T00:00:00.000Z'),
      },
    ]);
    storage.deleteRequired
      .mockRejectedValueOnce(new Error('Cloudinary caído'))
      .mockResolvedValueOnce(undefined);

    const result = await service.purgeExpired(new Date('2026-12-16T10:00:00.000Z'));

    expect(storage.deleteRequired).toHaveBeenCalledTimes(2);
    expect(newsRepo.delete).toHaveBeenCalledTimes(1);
    expect(newsRepo.delete).toHaveBeenCalledWith({ id: 'old-2' });
    expect(result).toEqual({ detected: 2, deleted: 1, failed: 1 });
  });
});

describe('esquemas de noticias', () => {
  const validInput = {
    title: '  Nueva noticia  ',
    bodyHtml: '<p>Cuerpo</p>',
    category: 'Eventos',
  };

  it('parsea una noticia válida sin exigir fecha', () => {
    const parsed = createNewsSchema.parse(validInput);

    expect(parsed.title).toBe('Nueva noticia');
    expect(parsed).not.toHaveProperty('publishedAt');
    expect(parsed.subtitle).toBeUndefined();
  });

  it('ignora publishedAt porque el backend genera la fecha', () => {
    const parsed = createNewsSchema.parse({
      ...validInput,
      publishedAt: 'no-fecha',
    });

    expect(parsed).not.toHaveProperty('publishedAt');
  });

  it('rechaza campos obligatorios vacíos y categoría inválida', () => {
    expect(
      createNewsSchema.safeParse({ ...validInput, title: '' }).success,
    ).toBe(false);
    expect(
      createNewsSchema.safeParse({ ...validInput, bodyHtml: '' }).success,
    ).toBe(false);
    expect(
      createNewsSchema.safeParse({ ...validInput, category: 'otra' }).success,
    ).toBe(false);
    expect(
      createNewsSchema.safeParse({
        bodyHtml: validInput.bodyHtml,
        category: validInput.category,
      }).success,
    ).toBe(false);
  });

  it('convierte el subtítulo vacío en null y exige al menos un campo al editar', () => {
    expect(
      createNewsSchema.parse({ ...validInput, subtitle: '  ' }).subtitle,
    ).toBeNull();
    expect(updateNewsSchema.safeParse({}).success).toBe(false);
    expect(
      updateNewsSchema.safeParse({ publishedAt: '2026-11-28T10:00:00.000Z' })
        .success,
    ).toBe(false);

    const parsed = updateNewsSchema.parse({
      subtitle: '',
      category: 'Gastronomía con Propósito',
    });
    expect(parsed.subtitle).toBeNull();
    expect(parsed.category).toBe('Gastronomía con Propósito');
  });

  it('valida el filtro por categoría del listado', () => {
    expect(listNewsQuerySchema.parse({ category: 'Actividades Río Luján' })).toEqual({
      category: 'Actividades Río Luján',
    });
    expect(listNewsQuerySchema.parse({})).toEqual({});
    expect(
      listNewsQuerySchema.safeParse({ category: 'invalida' }).success,
    ).toBe(false);
  });

  it('acepta un ttl válido opcional y rechaza uno inválido', () => {
    expect(createNewsSchema.parse(validInput).ttl).toBeUndefined();
    expect(
      createNewsSchema.parse({ ...validInput, ttl: '12_months' }).ttl,
    ).toBe('12_months');
    expect(
      createNewsSchema.safeParse({ ...validInput, ttl: '5_years' }).success,
    ).toBe(false);
    expect(
      updateNewsSchema.parse({ ttl: 'indefinite' }),
    ).toEqual({ ttl: 'indefinite' });
  });

  it('convierte page y limit a números y rechaza valores fuera de rango', () => {
    expect(listNewsQuerySchema.parse({ page: '2', limit: '20' })).toEqual({
      page: 2,
      limit: 20,
    });
    expect(listNewsQuerySchema.safeParse({ page: '0' }).success).toBe(false);
    expect(listNewsQuerySchema.safeParse({ limit: '21' }).success).toBe(false);
    expect(listNewsQuerySchema.safeParse({ limit: 'abc' }).success).toBe(false);
  });
});

describe('sanitización del cuerpo de noticias', () => {
  it('conserva el formato permitido y elimina scripts y atributos de evento', () => {
    const result = sanitizeNewsBody(
      '<h2>Título</h2><p>Hola <strong>mundo</strong><script>alert(1)</script></p><p onclick="x()">Fin</p>',
    );

    expect(result).toContain('<h2>Título</h2>');
    expect(result).toContain('<strong>mundo</strong>');
    expect(result).not.toContain('script');
    expect(result).not.toContain('onclick');
  });

  it('descarta imágenes embebidas y hrefs con esquemas no permitidos', () => {
    const result = sanitizeNewsBody(
      '<p><img src="x" onerror="alert(1)"></p><a href="javascript:alert(1)">link</a>',
    );

    expect(result).not.toContain('<img');
    expect(result).toMatch(/<a[^>]*>link<\/a>/);
    expect(result).not.toContain('javascript:');
    expect(result).toContain('rel="noopener noreferrer"');
  });

  it('permite enlaces http/https con target seguro', () => {
    const result = sanitizeNewsBody('<a href="https://example.org">Sitio</a>');

    expect(result).toContain('href="https://example.org"');
    expect(result).toContain('target="_blank"');
    expect(result).toContain('rel="noopener noreferrer"');
  });

  it('detecta que un cuerpo solo con scripts o etiquetas vacías no tiene contenido', () => {
    expect(hasNewsBodyContent('<script>alert(1)</script>')).toBe(false);
    expect(hasNewsBodyContent('<p>&nbsp;</p><p></p>')).toBe(false);
    expect(hasNewsBodyContent('<p>Noticia</p>')).toBe(true);
  });
});

describe('mapper de noticias', () => {
  const buildNews = (author?: { id: string }): News =>
    ({
      id: 'noticia-1',
      title: 'Título',
      subtitle: undefined,
      bodyHtml: '<p>Cuerpo</p>',
      publishedAt: new Date('2026-11-28T10:00:00.000Z'),
      category: 'Eventos',
      author,
      imageKey: 'news/portada',
      ttl: '6_months',
      expiresAt: new Date('2027-05-28T10:00:00.000Z'),
    }) as unknown as News;

  it('expone la URL de la imagen y no la clave, y normaliza la fecha', () => {
    const getUrl = vi.fn(() => 'https://cdn.test/news/portada.png');
    const storage = { getUrl } as unknown as StorageService;

    const result = toPublicNews(buildNews({ id: 'autor-1' }), storage);

    expect(result).toEqual({
      id: 'noticia-1',
      title: 'Título',
      subtitle: null,
      bodyHtml: '<p>Cuerpo</p>',
      publishedAt: '2026-11-28T10:00:00.000Z',
      category: 'Eventos',
      authorId: 'autor-1',
      imageUrl: 'https://cdn.test/news/portada.png',
      ttl: '6_months',
      expiresAt: '2027-05-28T10:00:00.000Z',
    });
    expect(getUrl).toHaveBeenCalledWith(
      'news/portada',
      expect.objectContaining({ folder: 'news' }),
    );
    expect(result).not.toHaveProperty('imageKey');
  });

  it('expone expiresAt null para noticias sin caducidad', () => {
    const storage = {
      getUrl: () => 'https://cdn.test/news/portada.png',
    } as unknown as StorageService;

    const indefinite = {
      id: 'noticia-1',
      title: 'Título',
      subtitle: undefined,
      bodyHtml: '<p>Cuerpo</p>',
      publishedAt: new Date('2026-11-28T10:00:00.000Z'),
      category: 'Eventos',
      imageKey: 'news/portada',
      ttl: 'indefinite',
      expiresAt: null,
    } as unknown as News;

    const result = toPublicNews(indefinite, storage);

    expect(result.ttl).toBe('indefinite');
    expect(result.expiresAt).toBeNull();
  });

  it('devuelve authorId null cuando la relación no está cargada', () => {
    const storage = {
      getUrl: () => 'https://cdn.test/news/portada.png',
    } as unknown as StorageService;

    expect(toPublicNews(buildNews(), storage).authorId).toBeNull();
  });

  it('expone un excerpt sin el cuerpo HTML en el listado', () => {
    const storage = {
      getUrl: () => 'https://cdn.test/news/portada.png',
    } as unknown as StorageService;

    const result = toPublicNewsListItem(buildNews({ id: 'autor-1' }), storage);

    expect(result.excerpt).toBe('Cuerpo');
    expect(result).not.toHaveProperty('bodyHtml');
    expect(result.imageUrl).toBe('https://cdn.test/news/portada.png');
    expect(result.expiresAt).toBe('2027-05-28T10:00:00.000Z');
    expect(result).not.toHaveProperty('ttl');
  });
});