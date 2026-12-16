import { CorporateContactMail } from './corporate-contact.mail.js';
import {
    DONATION_SUBJECT,
    DonationConsultationMail,
} from './donation-consultation.mail.js';
import type { MailContent } from './mail.types.js';
import {
    VOLUNTEER_SUBJECT,
    VolunteerApplicationMail,
} from './volunteer-application.mail.js';

describe('contact mails', () => {
    it('usa el título del usuario como asunto corporativo', () => {
        const mail: MailContent = CorporateContactMail.build({
            email: 'empresa@example.com',
            title: 'Propuesta de alianza',
            message: 'Hola',
        });

        expect(mail.subject).toBe('Propuesta de alianza');
        expect(mail.text).toContain('De: empresa@example.com');
        expect(mail.html).toContain('<strong>De:</strong> empresa@example.com');
    });

    it('escapa el HTML del cuerpo corporativo', () => {
        const mail = CorporateContactMail.build({
            email: 'empresa@example.com',
            title: 'Propuesta',
            message: '<script>alert(1)</script>\nGracias',
        });

        expect(mail.html).toContain(
            '&lt;script&gt;alert(1)&lt;/script&gt;<br>Gracias',
        );
        expect(mail.html).not.toContain('<script>');
    });

    it('usa el asunto predefinido para voluntariado', () => {
        const mail = VolunteerApplicationMail.build({
            email: 'voluntario@example.com',
            message: '<b>Quiero ayudar</b>',
        });

        expect(mail.subject).toBe(VOLUNTEER_SUBJECT);
        expect(mail.subject).toBe('Consulta sobre Voluntariado');
        expect(mail.html).toContain('&lt;b&gt;Quiero ayudar&lt;/b&gt;');
        expect(mail.html).toContain('voluntario@example.com');
    });

    it('usa el asunto predefinido para consultas de donaciones', () => {
        const mail = DonationConsultationMail.build({
            email: 'donante@example.com',
            message: '<b>Quiero donar</b>',
        });

        expect(mail.subject).toBe(DONATION_SUBJECT);
        expect(mail.subject).toBe('Consulta sobre Donaciones');
        expect(mail.html).toContain('&lt;b&gt;Quiero donar&lt;/b&gt;');
        expect(mail.html).toContain('donante@example.com');
    });
});