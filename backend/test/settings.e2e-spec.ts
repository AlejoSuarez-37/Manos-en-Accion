import type { INestApplication } from '@nestjs/common';
import { PasswordHasher } from '@nestjs/authentication';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Test, type TestingModule } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { Repository } from 'typeorm';
import { AppModule } from '../src/app.module.js';
import { AppSetting } from '../src/settings/entities/app-setting.entity.js';
import { SETTING_KEYS } from '../src/settings/settings.keys.js';

describe('Donation settings (e2e)', () => {
  let app: INestApplication<App>;
  let server: App;
  let settingsRepository: Repository<AppSetting>;

  const adminEmail = process.env.SEED_ADMIN_EMAIL ?? 'admin@manosenaccion.org';
  const adminPassword = process.env.SEED_ADMIN_PASSWORD ?? 'AdminPassword123';
  const editorEmail =
    process.env.SEED_EDITOR_EMAIL ?? 'editor@manosenaccion.org';
  const editorPassword =
    process.env.SEED_EDITOR_PASSWORD ?? 'EditorPassword123';
  const endpoint = '/api/settings/donations/mercadopago';
  const accessToken = 'APP_USR-123456789012345678901234';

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
    settingsRepository = app.get<Repository<AppSetting>>(
      getRepositoryToken(AppSetting),
    );
  });

  afterEach(async () => {
    await app.close();
  });

  const signIn = async (email: string, password: string) => {
    const agent = request.agent(server);
    await agent.post('/auth/login').send({ email, password }).expect(200);
    return agent;
  };

  it('requires authentication and denies editors', async () => {
    await request(server).get(endpoint).expect(401);
    await request(server)
      .put(endpoint)
      .send({ accessToken })
      .expect(401);

    const editor = await signIn(editorEmail, editorPassword);

    await editor.get(endpoint).expect(403);
    await editor.put(endpoint).send({ accessToken }).expect(403);
  });

  it('saves the token encrypted and never returns it', async () => {
    const admin = await signIn(adminEmail, adminPassword);

    const before = await admin.get(endpoint).expect(200);
    expect(before.body).toEqual({ configured: false, updatedAt: null });

    const saved = await admin
      .put(endpoint)
      .send({ accessToken })
      .expect(200);
    expect(saved.body).toEqual({ configured: true });
    expect(JSON.stringify(saved.body)).not.toContain(accessToken);

    const row = await settingsRepository.findOneBy({
      key: SETTING_KEYS.mercadoPagoAccessToken,
    });
    expect(row).not.toBeNull();
    expect(row?.isSecret).toBe(true);
    expect(row?.value).not.toContain(accessToken);
    expect(row?.value.startsWith('v1:')).toBe(true);
    expect(row?.updatedBy).toEqual(expect.any(String));

    const after = await admin.get(endpoint).expect(200);
    expect(after.body.configured).toBe(true);
    expect(after.body.updatedAt).toEqual(expect.any(String));
    expect(after.body).not.toHaveProperty('value');
    expect(JSON.stringify(after.body)).not.toContain(accessToken);
  });

  it('overwrites the previous token and keeps a single row', async () => {
    const admin = await signIn(adminEmail, adminPassword);

    await admin.put(endpoint).send({ accessToken }).expect(200);
    const first = await settingsRepository.findOneBy({
      key: SETTING_KEYS.mercadoPagoAccessToken,
    });

    const newToken = 'TEST-98765432109876543210';
    await admin.put(endpoint).send({ accessToken: newToken }).expect(200);

    const rows = await settingsRepository.find();
    const second = await settingsRepository.findOneBy({
      key: SETTING_KEYS.mercadoPagoAccessToken,
    });

    expect(rows).toHaveLength(1);
    expect(second?.value).not.toBe(first?.value);
    expect(second?.value).not.toContain(newToken);
  });

  it('rejects an invalid access token', async () => {
    const admin = await signIn(adminEmail, adminPassword);

    await admin.put(endpoint).send({ accessToken: '' }).expect(400);
    await admin.put(endpoint).send({ accessToken: 'corto' }).expect(400);
    await admin.put(endpoint).send({}).expect(400);
  });
});
