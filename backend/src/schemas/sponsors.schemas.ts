import { z } from 'zod';

const nameSchema = z.string().trim().min(1).max(120);
const websiteUrlSchema = z.preprocess(
    (value) => (value === '' ? null : value), z
        .url()
        .trim()
        .max(2048)
        .refine((value) => ['http:', 'https:'].includes(new URL(value).protocol), {
            message: 'Solo se permiten URLs http o https',
        })
        .nullable()
        .optional(),
);

export const createSponsorSchema = z.object({
    name: nameSchema,
    websiteUrl: websiteUrlSchema,
});

export const updateSponsorSchema = z.object({
    name: nameSchema.optional(),
    websiteUrl: websiteUrlSchema,
});

export const sponsorIdParamSchema = z.uuid();

export type CreateSponsorDto = z.infer<typeof createSponsorSchema>;
export type UpdateSponsorDto = z.infer<typeof updateSponsorSchema>;
