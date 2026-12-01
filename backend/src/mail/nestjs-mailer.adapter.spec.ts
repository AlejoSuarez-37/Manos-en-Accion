import type { MailerService } from '@nestjs-modules/mailer';
import type { MailMessage } from './mail-sender.port.js';
import { NestjsMailerAdapter } from './nestjs-mailer.adapter.js';

describe('NestjsMailerAdapter', () => {
    let sendMail: ReturnType<typeof vi.fn>;
    let adapter: NestjsMailerAdapter;

    beforeEach(() => {
        sendMail = vi.fn().mockResolvedValue(undefined);
        adapter = new NestjsMailerAdapter(
            { sendMail } as unknown as MailerService,
        );
    });

    it('delega el envío en MailerService', async () => {
        const message: MailMessage = {
            to: 'info@example.com',
            replyTo: 'empresa@example.com',
            subject: 'Alianza',
            text: 'Hola',
            html: 'Hola',
            headers: { 'X-Idempotency-Key': 'key' },
        };

        await adapter.send(message);

        expect(sendMail).toHaveBeenCalledTimes(1);
        expect(sendMail).toHaveBeenCalledWith(message);
    });

    it('propaga los errores del proveedor', async () => {
        sendMail.mockRejectedValueOnce(new Error('SMTP caído'));

        await expect(
            adapter.send({
                to: 'info@example.com',
                replyTo: 'empresa@example.com',
                subject: 'Alianza',
                text: 'Hola',
                html: 'Hola',
            }),
        ).rejects.toThrow('SMTP caído');
    });
});