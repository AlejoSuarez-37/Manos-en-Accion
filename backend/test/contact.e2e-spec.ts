import type { INestApplication } from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Test, type TestingModule } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { Repository } from 'typeorm';
import { AppModule } from '../src/app.module.js';
import { MAIL_SENDER } from '../src/mail/mail-sender.port.js';
import { AppSetting } from '../src/settings/entities/app-setting.entity.js';
import { SETTING_KEYS } from '../src/settings/settings.keys.js';

describe('Contact (e2e)', () => {
    let app: INestApplication<App>;
    let server: App;
    let send: ReturnType<typeof vi.fn>;
    let settingsRepository: Repository<AppSetting>;

    beforeEach(async () => {
        send = vi.fn().mockResolvedValue(undefined);

        const moduleFixture: TestingModule = await Test.createTestingModule({
            imports: [AppModule],
        })
            .overrideProvider(MAIL_SENDER)
            .useValue({ send })
            .compile();

        app = moduleFixture.createNestApplication();
        await app.init();
        server = app.getHttpServer();
        settingsRepository = app.get<Repository<AppSetting>>(
            getRepositoryToken(AppSetting),
        );
    });

    afterEach(async () => {
        await settingsRepository.delete([
            { key: SETTING_KEYS.corporateContactEmail },
            { key: SETTING_KEYS.volunteerContactEmail },
            { key: SETTING_KEYS.donationContactEmail },
        ]);
        await app.close();
    });

    it('envía una consulta corporativa', async () => {
        await request(server)
            .post('/api/contact/corporate')
            .send({
                email: 'corporativo-e2e@example.com',
                title: 'Consulta corporativa',
                message: 'Mensaje corporativo',
            })
            .expect(200, { message: 'Correo enviado correctamente' });

        const options = send.mock.calls[0][0];
        expect(options.to).toBe('info@example.com');
        expect(options.replyTo).toBe('corporativo-e2e@example.com');
        expect(options.subject).toBe('Consulta corporativa');
        expect(options.text).toContain('Mensaje corporativo');
    });

    it('envía una consulta de voluntariado', async () => {
        await request(server)
            .post('/api/contact/volunteer')
            .send({
                email: 'voluntario-e2e@example.com',
                message: 'Quiero colaborar',
            })
            .expect(200, { message: 'Correo enviado correctamente' });

        const options = send.mock.calls[0][0];
        expect(options.to).toBe('voluntarios@example.com');
        expect(options.replyTo).toBe('voluntario-e2e@example.com');
        expect(options.subject).toBe('Consulta sobre Voluntariado');
    });

    it('envía una consulta sobre donaciones', async () => {
        await request(server)
            .post('/api/contact/donation')
            .send({
                email: 'donante-e2e@example.com',
                message: 'Quiero donar',
            })
            .expect(200, { message: 'Correo enviado correctamente' });

        const options = send.mock.calls[0][0];
        expect(options.to).toBe('donaciones@example.com');
        expect(options.replyTo).toBe('donante-e2e@example.com');
        expect(options.subject).toBe('Consulta sobre Donaciones');
    });

    it('usa las casillas configuradas en app_settings', async () => {
        await settingsRepository.save([
            settingsRepository.create({
                key: SETTING_KEYS.corporateContactEmail,
                value: 'alianzas@manosenaccion.org',
            }),
            settingsRepository.create({
                key: SETTING_KEYS.volunteerContactEmail,
                value: 'sumate@manosenaccion.org',
            }),
            settingsRepository.create({
                key: SETTING_KEYS.donationContactEmail,
                value: 'donar@manosenaccion.org',
            }),
        ]);

        await request(server)
            .post('/api/contact/corporate')
            .send({
                email: 'empresa-e2e@example.com',
                title: 'Alianza',
                message: 'Mensaje',
            })
            .expect(200);
        await request(server)
            .post('/api/contact/volunteer')
            .send({
                email: 'voluntario-e2e@example.com',
                message: 'Mensaje',
            })
            .expect(200);
        await request(server)
            .post('/api/contact/donation')
            .send({
                email: 'donante-e2e@example.com',
                message: 'Mensaje',
            })
            .expect(200);

        expect(send.mock.calls[0][0].to).toBe('alianzas@manosenaccion.org');
        expect(send.mock.calls[1][0].to).toBe('sumate@manosenaccion.org');
        expect(send.mock.calls[2][0].to).toBe('donar@manosenaccion.org');
    });

    it('rechaza datos inválidos con 400', async () => {
        await request(server)
            .post('/api/contact/corporate')
            .send({ email: 'invalido', title: '', message: '' })
            .expect(400);

        expect(send).not.toHaveBeenCalled();
    });

    it('responde 502 si falla el envío', async () => {
        send.mockRejectedValueOnce(new Error('SMTP caído'));

        await request(server)
            .post('/api/contact/volunteer')
            .send({
                email: 'fallo-e2e@example.com',
                message: 'Mensaje',
            })
            .expect(502);
    });
});