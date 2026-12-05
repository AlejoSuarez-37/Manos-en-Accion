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
