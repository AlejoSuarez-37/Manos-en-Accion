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

describe('Public site settings (e2e)', () => {
  let app: INestApplication<App>;
  let server: App;
  let settingsRepository: Repository<AppSetting>;

  const adminEmail = process.env.SEED_ADMIN_EMAIL ?? 'admin@manosenaccion.org';
  const adminPassword = process.env.SEED_ADMIN_PASSWORD ?? 'AdminPassword123';
  const editorEmail =
    process.env.SEED_EDITOR_EMAIL ?? 'editor@manosenaccion.org';
  const editorPassword =
    process.env.SEED_EDITOR_PASSWORD ?? 'EditorPassword123';
  const publicEndpoint = '/api/settings/public';
  const whatsappEndpoint = '/api/settings/whatsapp';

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

    await settingsRepository.delete({ key: SETTING_KEYS.whatsappPhone });
  });

  afterEach(async () => {
    await settingsRepository.delete({ key: SETTING_KEYS.whatsappPhone });
    await app.close();
  });

  const signIn = async (email: string, password: string) => {
    const agent = request.agent(server);
    await agent.post('/auth/login').send({ email, password }).expect(200);
    return agent;
  };

  it('returns public whatsapp setting as null by default', async () => {
    const response = await request(server).get(publicEndpoint).expect(200);

    expect(response.body).toMatchObject({ whatsappPhone: null });
    expect(response.body.donations).toEqual({
      bankName: null,
      accountType: null,
      accountNumber: null,
      cbu: null,
      alias: null,
      legalName: null,
      cuit: null,
      holder: null,
      donarOnlineUrl: null,
      helpUrl: null,
    });
  });

  it('allows admin to update whatsapp phone and exposes it publicly', async () => {
    const admin = await signIn(adminEmail, adminPassword);

    const saved = await admin
      .put(whatsappEndpoint)
      .send({ whatsappPhone: '+54 9 11 1234-5678' })
      .expect(200);

    expect(saved.body).toEqual({ whatsappPhone: '5491112345678' });

    const row = await settingsRepository.findOneBy({
      key: SETTING_KEYS.whatsappPhone,
    });
    expect(row).not.toBeNull();
    expect(row?.value).toBe('5491112345678');
    expect(row?.isSecret).toBe(false);
    expect(row?.updatedBy).toEqual(expect.any(String));

    const publicResponse = await request(server).get(publicEndpoint).expect(200);
    expect(publicResponse.body).toMatchObject({
      whatsappPhone: '5491112345678',
    });
    expect(publicResponse.body).not.toHaveProperty('mercadoPagoAccessToken');
    expect(JSON.stringify(publicResponse.body)).not.toContain('@');
  });

  it('rejects whatsapp updates from anonymous users and editors', async () => {
    await request(server)
      .put(whatsappEndpoint)
      .send({ whatsappPhone: '5491112345678' })
      .expect(401);

    const editor = await signIn(editorEmail, editorPassword);

    await editor
      .put(whatsappEndpoint)
      .send({ whatsappPhone: '5491112345678' })
      .expect(403);
  });

  it('rejects invalid whatsapp numbers', async () => {
    const admin = await signIn(adminEmail, adminPassword);

    await admin.put(whatsappEndpoint).send({ whatsappPhone: '' }).expect(400);
    await admin.put(whatsappEndpoint).send({ whatsappPhone: 'abc' }).expect(400);
    await admin.put(whatsappEndpoint).send({}).expect(400);
  });
});
