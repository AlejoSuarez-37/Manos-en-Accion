import type { INestApplication } from '@nestjs/common';
import { PasswordHasher } from '@nestjs/authentication';
import { Test, type TestingModule } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { MercadoPagoClient } from '../src/donations/mercado-pago.client.js';

describe('Donations (e2e)', () => {
  let app: INestApplication<App>;
  let server: App;
  let mercadoPago: { createPreference: ReturnType<typeof vi.fn> };

  const adminEmail = process.env.SEED_ADMIN_EMAIL ?? 'admin@manosenaccion.org';
  const adminPassword = process.env.SEED_ADMIN_PASSWORD ?? 'AdminPassword123';
  const endpoint = '/api/donations/mercadopago/preference';

  beforeEach(async () => {
    mercadoPago = {
      createPreference: vi.fn().mockResolvedValue({
        initPoint: 'https://www.mercadopago.com.ar/checkout/v1/redirect?pref_id=test',
        preferenceId: 'pref-test-123',
      }),
    };

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PasswordHasher)
      .useValue(new PasswordHasher({ logN: 10 }))
      .overrideProvider(MercadoPagoClient)
      .useValue(mercadoPago)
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

  it('rechaza montos inválidos', async () => {
    await request(server).post(endpoint).send({ amount: 0 }).expect(400);
    await request(server).post(endpoint).send({ amount: -10 }).expect(400);
    await request(server).post(endpoint).send({ amount: 'abc' }).expect(400);
    await request(server).post(endpoint).send({}).expect(400);
  });

  it('devuelve 503 cuando Mercado Pago no está configurado', async () => {
    const response = await request(server)
      .post(endpoint)
      .send({ amount: 1000 })
      .expect(503);

    expect(response.body.message).toContain('no está configurado');
    expect(mercadoPago.createPreference).not.toHaveBeenCalled();
  });

  it('crea la preferencia y devuelve init_point para visitantes', async () => {
    const admin = await signIn(adminEmail, adminPassword);
    await admin
      .put('/api/settings/donations/mercadopago')
      .send({ accessToken: 'APP_USR-123456789012345678901234' })
      .expect(200);

    const response = await request(server)
      .post(endpoint)
      .send({ amount: 2500 })
      .expect(200);

    expect(response.body).toEqual({
      init_point:
        'https://www.mercadopago.com.ar/checkout/v1/redirect?pref_id=test',
      preference_id: 'pref-test-123',
    });
    expect(mercadoPago.createPreference).toHaveBeenCalledWith(
      'APP_USR-123456789012345678901234',
      expect.objectContaining({
        amount: 2500,
        externalReference: expect.any(String),
        backUrls: {
          success: expect.stringContaining('/donar/exito'),
          pending: expect.stringContaining('/donar/pendiente'),
          failure: expect.stringContaining('/donar/error'),
        },
      }),
    );
  });

  it('devuelve 502 cuando el SDK falla', async () => {
    const admin = await signIn(adminEmail, adminPassword);
    await admin
      .put('/api/settings/donations/mercadopago')
      .send({ accessToken: 'APP_USR-123456789012345678901234' })
      .expect(200);
    mercadoPago.createPreference.mockRejectedValueOnce(new Error('MP down'));

    const response = await request(server)
      .post(endpoint)
      .send({ amount: 1000 })
      .expect(502);

    expect(response.body.message).not.toContain('MP down');
  });
});
