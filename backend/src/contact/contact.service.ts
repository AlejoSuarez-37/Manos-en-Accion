import { BadGatewayException, Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'node:crypto';
import { MAIL_SENDER, type MailSender } from '../mail/mail-sender.port.js';
import type {
    CorporateContactDto,
    VolunteerApplicationDto,
} from '../schemas/contact.schemas.js';
import { CorporateContactMail } from './mail/corporate-contact.mail.js';
import type { MailContent } from './mail/mail.types.js';
import { VolunteerApplicationMail } from './mail/volunteer-application.mail.js';

export type ContactResult = { message: string };

@Injectable()
export class ContactService {
    private readonly logger = new Logger(ContactService.name);

    constructor(
        @Inject(MAIL_SENDER)
        private readonly mailSender: MailSender,
        private readonly config: ConfigService,
    ) { }

    async sendCorporate(input: CorporateContactDto): Promise<ContactResult> {
        const mail = CorporateContactMail.build(input);

        return this.send(
            this.config.getOrThrow<string>('CONTACT_CORPORATE_EMAIL'),
            input.email,
            mail,
        );
    }

    async sendVolunteer(input: VolunteerApplicationDto): Promise<ContactResult> {
        const mail = VolunteerApplicationMail.build(input);

        return this.send(
            this.config.getOrThrow<string>('CONTACT_VOLUNTEER_EMAIL'),
            input.email,
            mail,
        );
    }

    private async send(
        to: string,
        replyTo: string,
        mail: MailContent,
    ): Promise<ContactResult> {
        try {
            await this.mailSender.send({
                to,
                replyTo,
                subject: mail.subject,
                text: mail.text,
                html: mail.html,
                headers: { 'X-Idempotency-Key': randomUUID() },
            });

            return { message: 'Correo enviado correctamente' };
        } catch (error) {
            this.logger.error(
                'No se pudo enviar el correo de contacto',
                String(error),
            );
            throw new BadGatewayException('No se pudo enviar el correo de contacto');
        }
    }
}