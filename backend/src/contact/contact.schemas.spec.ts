import {
    corporateContactSchema,
    donationConsultationSchema,
    volunteerApplicationSchema,
} from '../schemas/contact.schemas.js';

describe('contact schemas', () => {
    it('acepta una consulta corporativa válida y recorta espacios', () => {
        const result = corporateContactSchema.safeParse({
            email: 'empresa@example.com',
            title: '  Propuesta de alianza  ',
            message: '  Nos gustaría conversar.  ',
        });

        expect(result.success).toBe(true);
        if (result.success) {
            expect(result.data).toEqual({
                email: 'empresa@example.com',
                title: 'Propuesta de alianza',
                message: 'Nos gustaría conversar.',
            });
        }
    });

    it('acepta una postulación válida', () => {
        expect(
            volunteerApplicationSchema.safeParse({
                email: 'voluntario@example.com',
                message: 'Quiero sumarme',
            }).success,
        ).toBe(true);
    });

    it.each([
        { email: 'invalido', title: 'Asunto', message: 'Mensaje' },
        { email: 'empresa@example.com', title: '   ', message: 'Mensaje' },
        { email: 'empresa@example.com', title: 'Asunto', message: '   ' },
    ])('rechaza datos inválidos %#', (input) => {
        expect(corporateContactSchema.safeParse(input).success).toBe(false);
    });

    it('rechaza una postulación sin mensaje', () => {
        expect(
            volunteerApplicationSchema.safeParse({
                email: 'voluntario@example.com',
                message: '',
            }).success,
        ).toBe(false);
    });

    it('acepta una consulta de donaciones válida', () => {
        expect(
            donationConsultationSchema.safeParse({
                email: 'donante@example.com',
                message: '¿Cómo puedo donar?',
            }).success,
        ).toBe(true);
    });

    it('rechaza una consulta de donaciones sin mensaje', () => {
        expect(
            donationConsultationSchema.safeParse({
                email: 'donante@example.com',
                message: '',
            }).success,
        ).toBe(false);
    });
});