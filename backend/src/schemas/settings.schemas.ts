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
