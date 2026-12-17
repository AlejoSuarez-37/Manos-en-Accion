import { z } from 'zod';

const accessTokenSchema = z
    .string()
    .trim()
    .min(20, 'El access token debe tener al menos 20 caracteres')
    .max(512, 'El access token no puede superar los 512 caracteres');

export const updateMercadoPagoSettingsSchema = z.object({
    accessToken: accessTokenSchema,
});

export type UpdateMercadoPagoSettingsDto = z.infer<
    typeof updateMercadoPagoSettingsSchema
>;

const whatsappPhoneSchema = z
    .string()
    .trim()
    .min(8, 'El número de WhatsApp debe tener al menos 8 caracteres')
    .max(30, 'El número de WhatsApp no puede superar los 30 caracteres')
    .regex(
        /^[+\d][\d\s-]*$/,
        'El número de WhatsApp solo puede contener dígitos, espacios, guiones y un + inicial',
    )
    .transform((value) => value.replace(/[^\d]/g, ''))
    .refine(
        (value) => value.length >= 8 && value.length <= 20,
        'El número de WhatsApp debe tener entre 8 y 20 dígitos',
    );

export const updateWhatsAppSettingsSchema = z.object({
    whatsappPhone: whatsappPhoneSchema,
});

export type UpdateWhatsAppSettingsDto = z.infer<
    typeof updateWhatsAppSettingsSchema
>;

const recipientEmailSchema = z.preprocess(
    (value) => (typeof value === 'string' ? value.trim().toLowerCase() : value),
    z.email('Ingresá un correo electrónico válido').max(254),
);

export const updateContactSettingsSchema = z.object({
    corporateEmail: recipientEmailSchema,
    volunteerEmail: recipientEmailSchema,
    donationEmail: recipientEmailSchema,
});

export type UpdateContactSettingsDto = z.infer<
    typeof updateContactSettingsSchema
>;

const textField = (max: number) => z.string().trim().max(max).default('');

const optionalUrlField = z.preprocess(
    (value) => {
        if (typeof value !== 'string') {
            return value;
        }

        const trimmed = value.trim();
        return trimmed === '' ? undefined : trimmed;
    },
    z.url('Ingresá una URL válida').max(2048).optional(),
);

export const updateTransferSettingsSchema = z.object({
    bankName: textField(120),
    accountType: textField(80),
    accountNumber: textField(60),
    cbu: textField(40),
    alias: textField(120),
    legalName: textField(200),
    cuit: textField(20),
    holder: textField(200),
    donarOnlineUrl: optionalUrlField,
    helpUrl: optionalUrlField,
});

export type UpdateTransferSettingsDto = z.infer<
    typeof updateTransferSettingsSchema
>;
