import type { VolunteerApplicationDto } from '../../schemas/contact.schemas.js';
import { escapeHtml } from './escape-html.js';
import type { MailContent } from './mail.types.js';

export const VOLUNTEER_SUBJECT = 'Consulta sobre Voluntariado';

export class VolunteerApplicationMail {
    static build(input: VolunteerApplicationDto): MailContent {
        const sender = escapeHtml(input.email);
        const message = escapeHtml(input.message).replace(/\r?\n/g, '<br>');

        return {
            subject: VOLUNTEER_SUBJECT,
            text: `De: ${input.email}\n\n${input.message}`,
            html: `<p><strong>De:</strong> ${sender}</p><p>${message}</p>`,
        };
    }
}