import type { CorporateContactDto } from '../../schemas/contact.schemas.js';
import type { MailContent } from './mail.types.js';
import { escapeHtml } from './escape-html.js';

export class CorporateContactMail {
    static build(input: CorporateContactDto): MailContent {
        const sender = escapeHtml(input.email);
        const subject = escapeHtml(input.title);
        const message = escapeHtml(input.message).replace(/\r?\n/g, '<br>');

        return {
            subject: input.title,
            text: `De: ${input.email}\nAsunto: ${input.title}\n\n${input.message}`,
            html: `<p><strong>De:</strong> ${sender}</p><p><strong>Asunto:</strong> ${subject}</p><p>${message}</p>`,
        };
    }
}