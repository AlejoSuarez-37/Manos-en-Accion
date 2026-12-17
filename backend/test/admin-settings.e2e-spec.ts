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

describe('Admin settings (e2e)', () => {
  let app: INestApplication<App>;
  let server: App;
  let settingsRepository: Repository<AppSetting>;

  const adminEmail = process.env.SEED_ADMIN_EMAIL ?? 'admin@manosenaccion.org';
  const adminPassword = process.env.SEED_ADMIN_PASSWORD ?? 'AdminPassword123';
  const editorEmail =
    process.env.SEED_EDITOR_EMAIL ?? 'editor@manosenaccion.org';
  const editorPassword =
    process.env.SEED_EDITOR_PASSWORD ?? 'EditorPassword123';

  const managedKeys = Object.values(SETTING_KEYS);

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
    await settingsRepository.delete(managedKeys);
  });

  afterEach(async () => {
    await settingsRepository.delete(managedKeys);
    await app.close();
  });

  const signIn = async (email: string, password: string) => {
    const agent = request.agent(server);
    await agent.post('/auth/login').send({ email, password }).expect(200);
    return agent;
  };

  it('requires authentication and denies editors', async () => {
    await request(server).get('/api/settings/admin').expect(401);
    await request(server)
      .put('/api/settings/contact')
      .send({
        corporateEmail: 'empresa@example.com',
        volunteerEmail: 'voluntario@example.com',
        donationEmail: 'donaciones@example.com',
      })
      .expect(401);
    await request(server)
      .put('/api/settings/donations/transfer')
      .send({})
      .expect(401);

    const editor = await signIn(editorEmail, editorPassword);

    await editor.get('/api/settings/admin').expect(403);
    await editor
      .put('/api/settings/contact')
      .send({
        corporateEmail: 'empresa@example.com',
        volunteerEmail: 'voluntario@example.com',
        donationEmail: 'donaciones@example.com',
      })
      .expect(403);
    await editor.put('/api/settings/donations/transfer').send({}).expect(403);
  });

  it('returns the effective contact emails and the secret status', async () => {
    const admin = await signIn(adminEmail, adminPassword);

    const response = await admin.get('/api/settings/admin').expect(200);

    expect(response.body.contact).toEqual({
      corporateEmail: 'info@example.com',
      volunteerEmail: 'voluntarios@example.com',
      donationEmail: 'donaciones@example.com',
    });
    expect(response.body.whatsappPhone).toBeNull();
    expect(response.body.donations.mercadoPago).toEqual({
      configured: false,
      updatedAt: null,
      source: null,
    });
    expect(response.body.donations.transfer.bankName).toBeNull();
    expect(JSON.stringify(response.body)).not.toContain('accessToken');
  });

  it('updates the contact emails with normalized values', async () => {
    const admin = await signIn(adminEmail, adminPassword);

    const updated = await admin
      .put('/api/settings/contact')
      .send({
        corporateEmail: '  Alianzas@ManosEnAccion.org ',
        volunteerEmail: ' SUMATE@ManosEnAccion.org ',
        donationEmail: ' DONAR@ManosEnAccion.org ',
      })
      .expect(200);

    expect(updated.body).toEqual({
      corporateEmail: 'alianzas@manosenaccion.org',
      volunteerEmail: 'sumate@manosenaccion.org',
      donationEmail: 'donar@manosenaccion.org',
    });

    const response = await admin.get('/api/settings/admin').expect(200);
    expect(response.body.contact).toEqual(updated.body);

    const publicResponse = await request(server)
      .get('/api/settings/public')
      .expect(200);
    expect(JSON.stringify(publicResponse.body)).not.toContain(
      'alianzas@manosenaccion.org',
    );
  });

  it('saves transfer data and exposes it publicly', async () => {
    const admin = await signIn(adminEmail, adminPassword);

    const saved = await admin
      .put('/api/settings/donations/transfer')
      .send({
        bankName: 'Banco Galicia',
        accountType: 'Cuenta corriente',
        accountNumber: '0000604 6689-8',
        cbu: '0070689220000000604688',
        alias: 'MANOS.EN.ACCION.GAL',
        legalName: 'Asociación Civil Manos en Acción',
        cuit: '30-71154835-8',
        holder: 'Manos en Acción',
        donarOnlineUrl: 'https://donaronline.org/manos-en-accion',
        helpUrl: 'https://www.helpargentina.org/es/ong/192',
      })
      .expect(200);

    expect(saved.body).toMatchObject({
      bankName: 'Banco Galicia',
      accountType: 'Cuenta corriente',
      cbu: '0070689220000000604688',
    });

    const publicResponse = await request(server)
      .get('/api/settings/public')
      .expect(200);
    expect(publicResponse.body.donations).toMatchObject({
      bankName: 'Banco Galicia',
      alias: 'MANOS.EN.ACCION.GAL',
      donarOnlineUrl: 'https://donaronline.org/manos-en-accion',
    });
  });

  it('validates contact emails and transfer URLs', async () => {
    const admin = await signIn(adminEmail, adminPassword);

    await admin
      .put('/api/settings/contact')
      .send({
        corporateEmail: 'no-es-email',
        volunteerEmail: 'x@example.com',
        donationEmail: 'donaciones@example.com',
      })
      .expect(400);
    await admin
      .put('/api/settings/donations/transfer')
      .send({ helpUrl: 'no-es-url' })
      .expect(400);
  });

  it('shows Mercado Pago as configured after saving a token', async () => {
    const admin = await signIn(adminEmail, adminPassword);
    const token = 'APP_USR-123456789012345678901234';

    await admin
      .put('/api/settings/donations/mercadopago')
      .send({ accessToken: token })
      .expect(200);

    const response = await admin.get('/api/settings/admin').expect(200);
    expect(response.body.donations.mercadoPago.configured).toBe(true);
    expect(response.body.donations.mercadoPago.source).toBe('database');
    expect(JSON.stringify(response.body)).not.toContain(token);
  });
});
