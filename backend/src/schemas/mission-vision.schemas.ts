import { z } from 'zod';

const textField = (max: number) =>
    z
        .string()
        .trim()
        .min(1, 'Este campo es obligatorio')
        .max(max, `No puede superar los ${max} caracteres`);

export const createMissionVisionSchema = z.object({
    whoWeAre: textField(4000),
    mission: textField(4000),
    vision: textField(4000),
});

export const updateMissionVisionSchema = z
    .object({
        whoWeAre: textField(4000).optional(),
        mission: textField(4000).optional(),
        vision: textField(4000).optional(),
    })
    .refine((value) => Object.keys(value).length > 0, {
        message: 'Debe enviar al menos un campo',
    });

export type CreateMissionVisionDto = z.infer<typeof createMissionVisionSchema>;
export type UpdateMissionVisionDto = z.infer<typeof updateMissionVisionSchema>;
