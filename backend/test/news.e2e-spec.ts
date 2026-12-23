import { PasswordHasher } from '@nestjs/authentication';
import type { INestApplication } from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import {
  STORAGE_ADAPTER,
  type StorageAdapter,
} from '../src/storage/storage.types.js';
import type { NewsCategory } from '../src/news/entities/news.entity.js';

describe('News (e2e)', () => {
  let app: INestApplication<App>;
  let server: App;
  let uploadMock: ReturnType<typeof vi.fn>;
  let deleteMock: ReturnType<typeof vi.fn>;
  let counter: number;

  const PNG = Buffer.from([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
  ]);
  const png = (extraBytes = 0) =>
    Buffer.concat([PNG, Buffer.alloc(extraBytes)]);
  const unknownId = '00000000-0000-0000-0000-000000000000';
  const datos = {
    title: 'Noticia institucional',
    bodyHtml: '<p>Cuerpo de la noticia</p>',
    category: 'Eventos' as NewsCategory,
  };

  const esperarFechaAutomatica = (
    valor: unknown,
    antes: number,
    despues: number,
  ) => {
    expect(typeof valor).toBe('string');
    const publicada = Date.parse(valor as string);
    expect(publicada).toBeGreaterThanOrEqual(antes - 1000);
    expect(publicada).toBeLessThanOrEqual(despues + 1000);
  };

  type Agent = ReturnType<typeof request.agent>;

  const adminEmail = process.env.SEED_ADMIN_EMAIL ?? 'admin@manosenaccion.org';
  const adminPassword = process.env.SEED_ADMIN_PASSWORD ?? 'AdminPassword123';
  const editorEmail =
    process.env.SEED_EDITOR_EMAIL ?? 'editor@manosenaccion.org';
  const editorPassword =
    process.env.SEED_EDITOR_PASSWORD ?? 'EditorPassword123';

  beforeEach(async () => {
    counter = 0;
    uploadMock = vi.fn(
      async (_file: unknown, _mime: string, rule: { folder: string }) => {
        const key = `${rule.folder}/foto-${++counter}`;
        return { key, url: `https://cdn.test/${key}` };
      },
    );
    deleteMock = vi.fn(async () => undefined);

    const adapter = {
      upload: uploadMock,
      delete: deleteMock,
      getUrl: (key: string) => `https://cdn.test/${key}`,
    } as unknown as StorageAdapter;

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PasswordHasher)
      .useValue(new PasswordHasher({ logN: 10 }))
      .overrideProvider(STORAGE_ADAPTER)
      .useValue(adapter)
      .compile();

    app = moduleFixture.createNestApplication();
    await app.init();
    server = app.getHttpServer();
  });

  afterEach(async () => {
    await app.close();
  });

  const signIn = async (email: string, password: string): Promise<Agent> => {
    const agent = request.agent(server);
    await agent.post('/auth/login').send({ email, password }).expect(200);
    return agent;
  };

  const createNews = (
    agent: Agent,
    overrides: {
      title?: string;
      subtitle?: string;
      bodyHtml?: string;
      category?: NewsCategory;
      ttl?: string;
      file?: Buffer;
      filename?: string;
    } = {},
  ) => {
    let req = agent.post('/news');

    if (overrides.title !== undefined) {
      req = req.field('title', overrides.title);
    }
    if (overrides.subtitle !== undefined) {
      req = req.field('subtitle', overrides.subtitle);
    }
    if (overrides.bodyHtml !== undefined) {
      req = req.field('bodyHtml', overrides.bodyHtml);
    }
    if (overrides.category !== undefined) {
      req = req.field('category', overrides.category);
    }
    if (overrides.ttl !== undefined) {
      req = req.field('ttl', overrides.ttl);
    }
    if (overrides.file !== undefined) {
      req = req.attach(
        'image',
        overrides.file,
        overrides.filename ?? 'noticia.png',
      );
    }
    return req;
  };

  it('lista públicamente, filtra por categoría, ordena por fecha y devuelve el detalle', async () => {
    const publicList = await request(server).get('/news').expect(200);
    expect(publicList.body).toEqual({
      items: [],
      total: 0,
      page: 1,
      limit: 10,
      totalPages: 0,
    });

    const admin = await signIn(adminEmail, adminPassword);
    await createNews(admin, { ...datos, title: 'Primera', file: png() }).expect(
      201,
    );
    await new Promise((resolve) => setTimeout(resolve, 20));
    await createNews(admin, {
      ...datos,
      title: 'Segunda',
      category: 'Gastronomía con Propósito',
      file: png(),
    }).expect(201);

    const listado = await request(server).get('/news').expect(200);
    expect(
      listado.body.items.map((noticia: { title: string }) => noticia.title),
    ).toEqual(['Segunda', 'Primera']);

    const proyectos = await request(server)
      .get('/news?category=Gastronomía con Propósito')
      .expect(200);
    expect(proyectos.body.items).toHaveLength(1);
    expect(proyectos.body.items[0]).toMatchObject({
      title: 'Segunda',
      category: 'Gastronomía con Propósito',
    });
    expect(proyectos.body.items[0]).not.toHaveProperty('imageKey');
    expect(proyectos.body.items[0]).not.toHaveProperty('bodyHtml');
    expect(proyectos.body.items[0]).toHaveProperty('excerpt');

    const detalle = await request(server)
      .get(`/news/${proyectos.body.items[0].id}`)
      .expect(200);
    expect(detalle.body.title).toBe('Segunda');

    await request(server).get('/news?category=invalida').expect(400);
    await request(server).get('/news/not-a-uuid').expect(400);
    await request(server).get(`/news/${unknownId}`).expect(404);
  });

  it('busca por coincidencia parcial en título o subtítulo y combina con categoría', async () => {
    const admin = await signIn(adminEmail, adminPassword);

    await createNews(admin, {
      ...datos,
      title: 'Taller de huerta',
      subtitle: 'Cultivo urbano',
      file: png(),
    }).expect(201);
    await createNews(admin, {
      ...datos,
      title: 'Encuentro de voluntarios',
      subtitle: 'Huerta comunitaria',
      category: 'Voluntariado',
      file: png(),
    }).expect(201);
    await createNews(admin, {
      ...datos,
      title: 'Feria de libros',
      category: 'Actividades Río Luján',
      file: png(),
    }).expect(201);

    const porTitulo = await request(server)
      .get('/news?search=huerta')
      .expect(200);
    expect(
      porTitulo.body.items.map((noticia: { title: string }) => noticia.title),
    ).toEqual(
      expect.arrayContaining(['Taller de huerta', 'Encuentro de voluntarios']),
    );

    const combinado = await request(server)
      .get('/news?search=huerta&category=Voluntariado')
      .expect(200);
    expect(combinado.body.items).toHaveLength(1);
    expect(combinado.body.items[0].title).toBe('Encuentro de voluntarios');

    const sinResultados = await request(server)
      .get('/news?search=inexistente')
      .expect(200);
    expect(sinResultados.body.items).toEqual([]);

    await request(server)
      .get(`/news?search=${'a'.repeat(101)}`)
      .expect(400);
  });

  it('pagina los resultados, expone el total y valida los límites', async () => {
    const admin = await signIn(adminEmail, adminPassword);
    for (let i = 1; i <= 12; i += 1) {
      await createNews(admin, {
        ...datos,
        title: `Noticia ${i}`,
        file: png(),
      }).expect(201);
    }

    const primera = await request(server)
      .get('/news?page=1&limit=10')
      .expect(200);
    expect(primera.body).toMatchObject({
      total: 12,
      page: 1,
      limit: 10,
      totalPages: 2,
    });
    expect(primera.body.items).toHaveLength(10);

    const segunda = await request(server)
      .get('/news?page=2&limit=10')
      .expect(200);
    expect(segunda.body.items).toHaveLength(2);

    await request(server).get('/news?page=0').expect(400);
    await request(server).get('/news?limit=0').expect(400);
    await request(server).get('/news?limit=21').expect(400);
  });

  it('exige sesión para escrituras y valida datos, imagen y errores del proveedor', async () => {
    await createNews(request.agent(server), {
      ...datos,
      file: png(),
    }).expect(401);

    const admin = await signIn(adminEmail, adminPassword);

    await createNews(admin, {
      ...datos,
      category: undefined,
      file: png(),
    }).expect(400);
    await createNews(admin, { ...datos }).expect(400);
    await createNews(admin, {
      ...datos,
      bodyHtml: '<script>alert(1)</script>',
      file: png(),
    }).expect(400);
    await createNews(admin, {
      ...datos,
      file: png(5 * 1024 * 1024),
    }).expect(400);
    expect(uploadMock).not.toHaveBeenCalled();

    await createNews(admin, {
      ...datos,
      file: Buffer.from('<script>alert(1)</script>'),
      filename: 'noticia.png',
    }).expect(415);

    uploadMock.mockRejectedValueOnce(new Error('Cloudinary caído'));
    await createNews(admin, { ...datos, file: png() }).expect(502);
  });

  it('previsualiza sanitizando sin guardar ni subir imágenes, y exige sesión', async () => {
    await request.agent(server).post('/news/preview').send(datos).expect(401);

    const admin = await signIn(adminEmail, adminPassword);
    const antes = Date.now();
    const preview = await admin
      .post('/news/preview')
      .send({
        ...datos,
        subtitle: '   ',
        bodyHtml: '<p>Hola<script>alert(1)</script></p>',
      })
      .expect(200);
    const despues = Date.now();

    expect(preview.body).toMatchObject({
      title: 'Noticia institucional',
      subtitle: null,
      bodyHtml: '<p>Hola</p>',
      category: 'Eventos',
    });
    esperarFechaAutomatica(preview.body.publishedAt, antes, despues);
    expect(uploadMock).not.toHaveBeenCalled();
    const listado = await request(server).get('/news').expect(200);
    expect(listado.body.items).toEqual([]);
  });

  it('crea noticias sanitizadas con el autor de la sesión y sin exponer la clave de imagen', async () => {
    const admin = await signIn(adminEmail, adminPassword);
    const yo = await admin.get('/auth/me').expect(200);

    const antes = Date.now();
    const creada = await createNews(admin, {
      ...datos,
      subtitle: 'Subtítulo',
      bodyHtml: '<p>Institucional<script>alert(1)</script></p>',
      file: png(),
    }).expect(201);
    const despues = Date.now();

    expect(creada.body).toMatchObject({
      title: 'Noticia institucional',
      subtitle: 'Subtítulo',
      bodyHtml: '<p>Institucional</p>',
      category: 'Eventos',
      authorId: yo.body.id,
    });
    esperarFechaAutomatica(creada.body.publishedAt, antes, despues);
    expect(creada.body.imageUrl).toContain('news/foto-1');
    expect(creada.body).not.toHaveProperty('imageKey');

    const detalle = await request(server)
      .get(`/news/${creada.body.id}`)
      .expect(200);
    expect(detalle.body.authorId).toBe(yo.body.id);
  });

  it('asigna ttl por defecto, calcula la caducidad y reinicia el timer al cambiarlo', async () => {
    const admin = await signIn(adminEmail, adminPassword);

    const creada = await createNews(admin, {
      ...datos,
      file: png(),
    }).expect(201);
    expect(creada.body.ttl).toBe('6_months');
    expect(creada.body.expiresAt).toBeTruthy();
    const primeraCaducidad = creada.body.expiresAt as string;

    await new Promise((resolve) => setTimeout(resolve, 20));

    const conDoce = await createNews(admin, {
      ...datos,
      title: 'Con doce meses',
      ttl: '12_months',
      file: png(),
    }).expect(201);
    expect(conDoce.body.ttl).toBe('12_months');
    expect(conDoce.body.expiresAt).toBeTruthy();

    const sinCaducidad = await createNews(admin, {
      ...datos,
      title: 'Indefinida',
      ttl: 'indefinite',
      file: png(),
    }).expect(201);
    expect(sinCaducidad.body.ttl).toBe('indefinite');
    expect(sinCaducidad.body.expiresAt).toBeNull();

    const id = creada.body.id as string;
    const actualizada = await admin
      .patch(`/news/${id}`)
      .field('ttl', '12_months')
      .expect(200);
    expect(actualizada.body.ttl).toBe('12_months');
    expect(actualizada.body.expiresAt).toBeTruthy();
    expect(actualizada.body.expiresAt).not.toBe(primeraCaducidad);

    await admin.patch(`/news/${id}`).field('ttl', '5_years').expect(400);
  });

  it('permite editar a editores con PUT y PATCH, reemplaza la imagen y rechaza un PATCH vacío', async () => {
    const editor = await signIn(editorEmail, editorPassword);
    const creada = await createNews(editor, {
      ...datos,
      file: png(),
    }).expect(201);
    const id = creada.body.id as string;

    const actualizada = await editor
      .put(`/news/${id}`)
      .field('title', 'Actualizada PUT')
      .field('subtitle', '')
      .field('bodyHtml', '<p>Nuevo <b>cuerpo</b><script>alert(1)</script></p>')
      .field('publishedAt', '2026-11-30T10:00:00.000Z')
      .field('category', 'Voluntariado')
      .attach('image', png(), 'nueva.png')
      .expect(200);

    expect(actualizada.body).toMatchObject({
      title: 'Actualizada PUT',
      subtitle: null,
      bodyHtml: '<p>Nuevo <b>cuerpo</b></p>',
      publishedAt: creada.body.publishedAt,
      category: 'Voluntariado',
    });
    expect(actualizada.body.imageUrl).toContain('news/foto-2');
    expect(deleteMock).toHaveBeenCalledWith('news/foto-1', 'image');

    const parcial = await editor
      .patch(`/news/${id}`)
      .field('title', 'Solo título')
      .expect(200);
    expect(parcial.body.title).toBe('Solo título');
    expect(uploadMock).toHaveBeenCalledTimes(2);
    expect(deleteMock).toHaveBeenCalledTimes(1);

    await editor.patch(`/news/${id}`).expect(400);
  });

  it('elimina la noticia y su imagen, y responde 404 si ya no existe', async () => {
    const admin = await signIn(adminEmail, adminPassword);
    const creada = await createNews(admin, {
      ...datos,
      file: png(),
    }).expect(201);
    const id = creada.body.id as string;

    await admin.delete(`/news/${id}`).expect(204);
    expect(deleteMock).toHaveBeenCalledWith('news/foto-1', 'image');

    await admin.get(`/news/${id}`).expect(404);
    await admin.delete(`/news/${id}`).expect(404);
    const listado = await request(server).get('/news').expect(200);
    expect(listado.body.items).toEqual([]);
  });

  it('responde 502 y conserva la fila si falla el borrado en Cloudinary', async () => {
    const admin = await signIn(adminEmail, adminPassword);
    const creada = await createNews(admin, {
      ...datos,
      file: png(),
    }).expect(201);
    const id = creada.body.id as string;

    deleteMock.mockRejectedValue(new Error('Cloudinary caído'));

    await admin.delete(`/news/${id}`).expect(502);

    const conservada = await request(server).get(`/news/${id}`).expect(200);
    expect(conservada.body.id).toBe(id);
    expect(deleteMock).toHaveBeenCalledWith('news/foto-1', 'image');
  });
});