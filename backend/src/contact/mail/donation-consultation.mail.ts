import type { DonationConsultationDto } from '../../schemas/contact.schemas.js';
import { escapeHtml } from './escape-html.js';
import type { MailContent } from './mail.types.js';

export const DONATION_SUBJECT = 'Consulta sobre Donaciones';

export class DonationConsultationMail {
    static build(input: DonationConsultationDto): MailContent {
        const sender = escapeHtml(input.email);
        const message = escapeHtml(input.message).replace(/\r?\n/g, '<br>');

        return {
            subject: DONATION_SUBJECT,
            text: `De: ${input.email}\n\n${input.message}`,
            html: `<p><strong>De:</strong> ${sender}</p><p>${message}</p>`,
        };
    }
}
