import type { INestApplication } from '@nestjs/common';
import { PasswordHasher } from '@nestjs/authentication';
import { Test, type TestingModule } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';

describe('Social links (e2e)', () => {
  let app: INestApplication<App>;
  let server: App;

  const endpoint = '/social-links';
  const unknownId = '00000000-0000-0000-0000-000000000000';
  const adminEmail = process.env.SEED_ADMIN_EMAIL ?? 'admin@manosenaccion.org';
  const adminPassword = process.env.SEED_ADMIN_PASSWORD ?? 'AdminPassword123';
  const editorEmail =
    process.env.SEED_EDITOR_EMAIL ?? 'editor@manosenaccion.org';
  const editorPassword =
    process.env.SEED_EDITOR_PASSWORD ?? 'EditorPassword123';

  const youtube = {
    name: 'YouTube',
    url: 'https://www.youtube.com/user/MANOSENACCIONARG',
    icon: 'youtube',
  };

  const instagram = {
    name: 'Instagram',
    url: 'https://www.instagram.com/manosenaccion/',
    icon: 'instagram',
  };

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PasswordHasher)
      .useValue(new PasswordHasher({ logN: 10 }))
      .compile();

    app = moduleFixture.createNestApplication();
    await app.init();
    server = app.getHttpServer();
  });

  afterEach(async () => {
    await app.close();
  });

  const signIn = async (email: string, password: string) => {
    const agent = request.agent(server);
    await agent.post('/auth/login').send({ email, password }).expect(200);
    return agent;
  };

  it('lista públicamente y crea redes con posición automática e ícono por defecto', async () => {
    const empty = await request(server).get(endpoint).expect(200);
    expect(empty.body).toEqual([]);

    const admin = await signIn(adminEmail, adminPassword);
    const first = await admin.post(endpoint).send(youtube).expect(201);
    expect(first.body).toMatchObject({
      ...youtube,
      position: 1,
    });
    expect(first.body).not.toHaveProperty('createdAt');
    expect(first.body).not.toHaveProperty('updatedAt');

    const second = await admin
      .post(endpoint)
      .send({ name: 'Otra red', url: 'https://example.org' })
      .expect(201);
    expect(second.body).toMatchObject({
      name: 'Otra red',
      url: 'https://example.org',
      icon: 'other',
      position: 2,
    });

    const list = await request(server).get(endpoint).expect(200);
    expect(list.body.map((item: { name: string }) => item.name)).toEqual([
      'YouTube',
      'Otra red',
    ]);
  });

  it('exige sesión para las operaciones protegidas y permite gestionar a un editor', async () => {
    await request(server).get(`${endpoint}/${unknownId}`).expect(401);
    await request(server).post(endpoint).send(youtube).expect(401);
    await request(server)
      .patch(`${endpoint}/${unknownId}`)
      .send({ name: 'Cambio' })
      .expect(401);
    await request(server).delete(`${endpoint}/${unknownId}`).expect(401);

    const editor = await signIn(editorEmail, editorPassword);
    const created = await editor.post(endpoint).send(instagram).expect(201);
    const id = created.body.id as string;

    const updated = await editor
      .patch(`${endpoint}/${id}`)
      .send({ name: 'Instagram oficial', icon: 'web' })
      .expect(200);
    expect(updated.body).toMatchObject({
      name: 'Instagram oficial',
      icon: 'web',
      url: instagram.url,
    });
  });

  it('actualiza todos los campos, reordena el listado y rechaza un PATCH vacío', async () => {
    const admin = await signIn(adminEmail, adminPassword);
    const first = await admin.post(endpoint).send(youtube).expect(201);
    const second = await admin.post(endpoint).send(instagram).expect(201);

    await admin.patch(`${endpoint}/${first.body.id}`).send({}).expect(400);

    const updated = await admin
      .patch(`${endpoint}/${first.body.id}`)
      .send({
        name: 'Canal de YouTube',
        url: 'https://www.youtube.com/@manosenaccion',
        icon: 'web',
        position: 3,
      })
      .expect(200);
    expect(updated.body).toMatchObject({
      name: 'Canal de YouTube',
      url: 'https://www.youtube.com/@manosenaccion',
      icon: 'web',
      position: 3,
    });

    await admin
      .patch(`${endpoint}/${second.body.id}`)
      .send({ position: 1 })
      .expect(200);

    const list = await request(server).get(endpoint).expect(200);
    expect(list.body.map((item: { name: string }) => item.name)).toEqual([
      'Instagram',
      'Canal de YouTube',
    ]);
  });

  it('impide repetir el ícono de una red social y permite varias con other', async () => {
    const admin = await signIn(adminEmail, adminPassword);
    const createdInstagram = await admin
      .post(endpoint)
      .send(instagram)
      .expect(201);

    const duplicate = await admin
      .post(endpoint)
      .send({ ...instagram, name: 'Instagram oficial' })
      .expect(409);
    expect(duplicate.body.message).toBe(
      'Ya existe una red social con el ícono Instagram',
    );

    const createdYoutube = await admin.post(endpoint).send(youtube).expect(201);
    const updateConflict = await admin
      .patch(`${endpoint}/${createdYoutube.body.id}`)
      .send({ icon: 'instagram' })
      .expect(409);
    expect(updateConflict.body.message).toBe(
      'Ya existe una red social con el ícono Instagram',
    );

    await admin
      .patch(`${endpoint}/${createdYoutube.body.id}`)
      .send({ icon: 'other' })
      .expect(200);
    await admin
      .post(endpoint)
      .send({
        name: 'Blog',
        url: 'https://example.org/blog',
        icon: 'other',
      })
      .expect(201);
    await admin
      .post(endpoint)
      .send({
        name: 'Newsletter',
        url: 'https://example.org/newsletter',
        icon: 'other',
      })
      .expect(201);
    await admin
      .patch(`${endpoint}/${createdInstagram.body.id}`)
      .send({ name: 'Instagram principal', icon: 'instagram' })
      .expect(200);

    const list = await request(server).get(endpoint).expect(200);
    expect(
      list.body.filter((item: { icon: string }) => item.icon === 'other'),
    ).toHaveLength(3);
  });

  it('valida ID, campos y URLs inseguras', async () => {
    const admin = await signIn(adminEmail, adminPassword);

    await admin.get(`${endpoint}/not-a-uuid`).expect(400);
    await admin.get(`${endpoint}/${unknownId}`).expect(404);
    await admin
      .patch(`${endpoint}/${unknownId}`)
      .send({ name: 'Cambio' })
      .expect(404);
    await admin.delete(`${endpoint}/${unknownId}`).expect(404);

    await admin.post(endpoint).send({ name: 'Sin URL' }).expect(400);
    await admin.post(endpoint).send({ url: 'https://example.org' }).expect(400);
    await admin
      .post(endpoint)
      .send({ ...youtube, name: '   ' })
      .expect(400);
    await admin
      .post(endpoint)
      .send({ ...youtube, url: 'javascript:alert(1)' })
      .expect(400);
    await admin
      .post(endpoint)
      .send({ ...youtube, icon: 'myspace' })
      .expect(400);
    await admin
      .post(endpoint)
      .send({ ...youtube, url: `https://example.org/${'x'.repeat(2048)}` })
      .expect(400);
  });

  it('elimina una red y compacta las posiciones posteriores', async () => {
    const admin = await signIn(adminEmail, adminPassword);
    const first = await admin.post(endpoint).send(youtube).expect(201);
    const second = await admin.post(endpoint).send(instagram).expect(201);
    const third = await admin
      .post(endpoint)
      .send({
        name: 'Facebook',
        url: 'https://www.facebook.com/manosenaccion/',
        icon: 'facebook',
      })
      .expect(201);

    await admin.delete(`${endpoint}/${second.body.id}`).expect(204);

    const list = await request(server).get(endpoint).expect(200);
    expect(
      list.body.map((item: { position: number; name: string }) => ({
        position: item.position,
        name: item.name,
      })),
    ).toEqual([
      { position: 1, name: 'YouTube' },
      { position: 2, name: 'Facebook' },
    ]);
    expect(list.body[0].id).toBe(first.body.id);
    expect(list.body[1].id).toBe(third.body.id);

    await admin.delete(`${endpoint}/${second.body.id}`).expect(404);
  });
});
