import { z } from 'zod';

export const createMercadoPagoPreferenceSchema = z.object({
    amount: z.coerce
        .number({ message: 'El monto debe ser numérico' })
        .finite('El monto debe ser un número válido')
        .positive('El monto debe ser mayor a cero')
        .max(5_000_000, 'El monto supera el máximo permitido'),
});

export type CreateMercadoPagoPreferenceDto = z.infer<
    typeof createMercadoPagoPreferenceSchema
>;
