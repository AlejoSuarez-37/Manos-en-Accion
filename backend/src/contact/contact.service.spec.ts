import { BadGatewayException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import type { MailSender } from '../mail/mail-sender.port.js';
import { SETTING_KEYS } from '../settings/settings.keys.js';
import type { SettingsService } from '../settings/settings.service.js';
import { ContactService } from './contact.service.js';

describe('ContactService', () => {
    let send: ReturnType<typeof vi.fn>;
    let settingsGet: ReturnType<typeof vi.fn>;
    let service: ContactService;

    beforeEach(() => {
        send = vi.fn().mockResolvedValue(undefined);
        settingsGet = vi.fn().mockResolvedValue(null);
        const mailSender = { send } as unknown as MailSender;
        const config = {
            get: (key: string) =>
                ({
                    CONTACT_CORPORATE_EMAIL: 'info@example.com',
                    CONTACT_VOLUNTEER_EMAIL: 'voluntarios@example.com',
                    CONTACT_DONATION_EMAIL: 'donaciones@example.com',
                })[key],
        } as unknown as ConfigService;
        const settings = {
            get: settingsGet,
        } as unknown as SettingsService;
        service = new ContactService(mailSender, config, settings);
    });

    it('envía la consulta corporativa a la casilla corporativa con Reply-To', async () => {
        await expect(
            service.sendCorporate({
                email: 'empresa@example.com',
                title: 'Alianza',
                message: 'Hola',
            }),
        ).resolves.toEqual({ message: 'Correo enviado correctamente' });

        const options = send.mock.calls[0][0];
        expect(options.to).toBe('info@example.com');
        expect(options.replyTo).toBe('empresa@example.com');
        expect(options.subject).toBe('Alianza');
        expect(options.headers['X-Idempotency-Key']).toMatch(
            /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
        );
    });

    it('envía la consulta de voluntariado a su casilla con el asunto fijo', async () => {
        await service.sendVolunteer({
            email: 'voluntario@example.com',
            message: 'Quiero sumarme',
        });

        const options = send.mock.calls[0][0];
        expect(options.to).toBe('voluntarios@example.com');
        expect(options.replyTo).toBe('voluntario@example.com');
        expect(options.subject).toBe('Consulta sobre Voluntariado');
    });

    it('envía la consulta de donaciones a su casilla con el asunto fijo', async () => {
        await service.sendDonation({
            email: 'donante@example.com',
            message: '¿Cómo puedo donar?',
        });

        const options = send.mock.calls[0][0];
        expect(options.to).toBe('donaciones@example.com');
        expect(options.replyTo).toBe('donante@example.com');
        expect(options.subject).toBe('Consulta sobre Donaciones');
    });

    it('prioriza las casillas configuradas en la base sobre las variables de entorno', async () => {
        settingsGet.mockImplementation(async (key: string) => {
            if (key === SETTING_KEYS.corporateContactEmail) {
                return 'nuevo-info@manosenaccion.org';
            }
            if (key === SETTING_KEYS.volunteerContactEmail) {
                return 'nuevo-voluntariado@manosenaccion.org';
            }
            return null;
        });

        await service.sendCorporate({
            email: 'empresa@example.com',
            title: 'Alianza',
            message: 'Hola',
        });
        await service.sendVolunteer({
            email: 'voluntario@example.com',
            message: 'Quiero sumarme',
        });

        expect(send.mock.calls[0][0].to).toBe(
            'nuevo-info@manosenaccion.org',
        );
        expect(send.mock.calls[1][0].to).toBe(
            'nuevo-voluntariado@manosenaccion.org',
        );
    });

    it('convierte fallos de SMTP en BadGatewayException', async () => {
        send.mockRejectedValueOnce(new Error('SMTP caído'));

        await expect(
            service.sendCorporate({
                email: 'empresa@example.com',
                title: 'Alianza',
                message: 'Hola',
            }),
        ).rejects.toBeInstanceOf(BadGatewayException);
    });
});
