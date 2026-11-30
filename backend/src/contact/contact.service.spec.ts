import { BadGatewayException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import type { MailerService } from '@nestjs-modules/mailer';
import { ContactService } from './contact.service.js';

describe('ContactService', () => {
    let sendMail: ReturnType<typeof vi.fn>;
    let service: ContactService;

    beforeEach(() => {
        sendMail = vi.fn().mockResolvedValue(undefined);
        const mailerService = { sendMail } as unknown as MailerService;
        const config = {
            getOrThrow: (key: string) =>
                ({
                    CONTACT_CORPORATE_EMAIL: 'info@example.com',
                    CONTACT_VOLUNTEER_EMAIL: 'voluntarios@example.com',
                })[key],
        } as unknown as ConfigService;
        service = new ContactService(mailerService, config);
    });

    it('envía la consulta corporativa a la casilla corporativa con Reply-To', async () => {
        await expect(
            service.sendCorporate({
                email: 'empresa@example.com',
                title: 'Alianza',
                message: 'Hola',
            }),
        ).resolves.toEqual({ message: 'Correo enviado correctamente' });

        const options = sendMail.mock.calls[0][0];
        expect(options.to).toBe('info@example.com');
        expect(options.replyTo).toBe('empresa@example.com');
        expect(options.subject).toBe('Alianza');
        expect(options.headers['X-Idempotency-Key']).toMatch(
            /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
        );
    });

    it('envía la postulación a la casilla de voluntariado con el asunto fijo', async () => {
        await service.sendVolunteer({
            email: 'voluntario@example.com',
            message: 'Quiero sumarme',
        });

        const options = sendMail.mock.calls[0][0];
        expect(options.to).toBe('voluntarios@example.com');
        expect(options.replyTo).toBe('voluntario@example.com');
        expect(options.subject).toBe('Postulante a Voluntariado');
    });

    it('convierte fallos de SMTP en BadGatewayException', async () => {
        sendMail.mockRejectedValueOnce(new Error('SMTP caído'));

        await expect(
            service.sendCorporate({
                email: 'empresa@example.com',
                title: 'Alianza',
                message: 'Hola',
            }),
        ).rejects.toBeInstanceOf(BadGatewayException);
    });
});