import { z } from 'zod';
import { socialLinkIcons } from '../social-links/entities/social-link.entity.js';

const nameSchema = z.string().trim().min(1).max(120);
const urlSchema = z
  .url()
  .trim()
  .max(2048)
  .refine(
    (value) => ['http:', 'https:'].includes(new URL(value).protocol),
    {
      message: 'Solo se permiten URLs http o https',
    },
  );
const iconSchema = z.enum(socialLinkIcons);
const positionSchema = z.preprocess(
  (value) => (value === '' ? undefined : value),
  z.coerce.number().int().positive().max(100_000).optional(),
);

export const createSocialLinkSchema = z.object({
  name: nameSchema,
  url: urlSchema,
  icon: iconSchema.default('other'),
});

export const updateSocialLinkSchema = z
  .object({
    name: nameSchema.optional(),
    url: urlSchema.optional(),
    icon: iconSchema.optional(),
    position: positionSchema,
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: 'Debe enviar al menos un campo',
  });

export const socialLinkIdParamSchema = z.uuid();

export type CreateSocialLinkDto = z.infer<typeof createSocialLinkSchema>;
export type UpdateSocialLinkDto = z.infer<typeof updateSocialLinkSchema>;
