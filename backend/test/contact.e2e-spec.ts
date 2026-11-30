import type { INestApplication } from '@nestjs/common';
import { MailerService } from '@nestjs-modules/mailer';
import { Test, type TestingModule } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';

describe('Contact (e2e)', () => {
    let app: INestApplication<App>;
    let server: App;
    let sendMail: ReturnType<typeof vi.fn>;

    beforeEach(async () => {
        sendMail = vi.fn().mockResolvedValue(undefined);

        const moduleFixture: TestingModule = await Test.createTestingModule({
            imports: [AppModule],
        })
            .overrideProvider(MailerService)
            .useValue({ sendMail })
            .compile();

        app = moduleFixture.createNestApplication();
        await app.init();
        server = app.getHttpServer();
    });

    afterEach(async () => {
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

        const options = sendMail.mock.calls[0][0];
        expect(options.to).toBe('info@example.com');
        expect(options.replyTo).toBe('corporativo-e2e@example.com');
        expect(options.subject).toBe('Consulta corporativa');
        expect(options.text).toContain('Mensaje corporativo');
    });

    it('envía una postulación de voluntariado', async () => {
        await request(server)
            .post('/api/contact/volunteer')
            .send({
                email: 'voluntario-e2e@example.com',
                message: 'Quiero colaborar',
            })
            .expect(200, { message: 'Correo enviado correctamente' });

        const options = sendMail.mock.calls[0][0];
        expect(options.to).toBe('voluntarios@example.com');
        expect(options.replyTo).toBe('voluntario-e2e@example.com');
        expect(options.subject).toBe('Postulante a Voluntariado');
    });

    it('rechaza datos inválidos con 400', async () => {
        await request(server)
            .post('/api/contact/corporate')
            .send({ email: 'invalido', title: '', message: '' })
            .expect(400);

        expect(sendMail).not.toHaveBeenCalled();
    });

    it('responde 502 si falla el envío', async () => {
        sendMail.mockRejectedValueOnce(new Error('SMTP caído'));

        await request(server)
            .post('/api/contact/volunteer')
            .send({
                email: 'fallo-e2e@example.com',
                message: 'Mensaje',
            })
            .expect(502);
    });
});