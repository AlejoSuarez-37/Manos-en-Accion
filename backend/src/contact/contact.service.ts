import {
    BadGatewayException,
    Inject,
    Injectable,
    InternalServerErrorException,
    Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'node:crypto';
import { MAIL_SENDER, type MailSender } from '../mail/mail-sender.port.js';
import type {
    CorporateContactDto,
    DonationConsultationDto,
    VolunteerApplicationDto,
} from '../schemas/contact.schemas.js';
import { SETTING_KEYS } from '../settings/settings.keys.js';
import { SettingsService } from '../settings/settings.service.js';
import { CorporateContactMail } from './mail/corporate-contact.mail.js';
import { DonationConsultationMail } from './mail/donation-consultation.mail.js';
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
        private readonly settings: SettingsService,
    ) { }

    async sendCorporate(input: CorporateContactDto): Promise<ContactResult> {
        const mail = CorporateContactMail.build(input);
        const to = await this.resolveRecipient(
            SETTING_KEYS.corporateContactEmail,
            'CONTACT_CORPORATE_EMAIL',
        );

        return this.send(to, input.email, mail);
    }

    async sendVolunteer(input: VolunteerApplicationDto): Promise<ContactResult> {
        const mail = VolunteerApplicationMail.build(input);
        const to = await this.resolveRecipient(
            SETTING_KEYS.volunteerContactEmail,
            'CONTACT_VOLUNTEER_EMAIL',
        );

        return this.send(to, input.email, mail);
    }

    async sendDonation(input: DonationConsultationDto): Promise<ContactResult> {
        const mail = DonationConsultationMail.build(input);
        const to = await this.resolveRecipient(
            SETTING_KEYS.donationContactEmail,
            'CONTACT_DONATION_EMAIL',
        );

        return this.send(to, input.email, mail);
    }

    private async resolveRecipient(
        settingKey: string,
        environmentKey: string,
    ): Promise<string> {
        const stored = await this.settings.get(settingKey);
        const recipient =
            stored?.trim() || this.config.get<string>(environmentKey)?.trim();

        if (!recipient) {
            this.logger.error(
                `No hay un correo receptor configurado (${settingKey} / ${environmentKey})`,
            );
            throw new InternalServerErrorException(
                'No hay un correo receptor configurado',
            );
        }

        return recipient;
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
