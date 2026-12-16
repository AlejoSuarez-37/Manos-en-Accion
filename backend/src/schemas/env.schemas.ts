import { z } from 'zod';

const durationSchema = z.string().regex(/^\d+(?:ms|s|m|h|d|w)$/);

const optionalNonEmpty = z.preprocess(
  (value) => (value === '' ? undefined : value),
  z.string().min(1).optional(),
);

const folderSchema = z.preprocess(
  (value) => (value === '' ? undefined : value),
  z.string().min(1).default('manos-en-accion'),
);

const optionalEmail = (fallback: string) =>
  z.preprocess(
    (value) => (value === '' ? undefined : value),
    z.email().default(fallback),
  );

const optionalUrl = z.preprocess(
  (value) => (value === '' ? undefined : value),
  z.url().optional(),
);

const publicSiteUrlSchema = z
  .preprocess(
    (value) => (value === '' ? undefined : value),
    z.url().default('http://localhost:3001'),
  )
  .refine(
    (value) => ['http:', 'https:'].includes(new URL(value).protocol),
    { message: 'PUBLIC_SITE_URL debe usar el esquema http:// o https://' },
  );

const settingsEncryptionKeySchema = z.preprocess(
  (value) => (value === '' ? undefined : value),
  z
    .string()
    .refine((value) => Buffer.from(value, 'base64').length === 32, {
      message:
        'SETTINGS_ENCRYPTION_KEY debe ser una clave base64 de 32 bytes',
    })
    .optional(),
);

export const envSchema = z
  .object({
    NODE_ENV: z
      .enum(['development', 'test', 'production'])
      .default('development'),
    PORT: z.coerce.number().int().positive().default(3000),
    CORS_ORIGIN: z.string().min(1),
    SESSION_IDLE_TTL: durationSchema.default('1d'),
    SESSION_ABSOLUTE_TTL: durationSchema.default('7d'),
    DATABASE_URL: z.url().optional(),
    TEST_DATABASE_URL: z.url().optional(),
    SEED_ADMIN_EMAIL: z.email(),
    SEED_ADMIN_PASSWORD: z.string().min(12).max(128),
    SEED_EDITOR_EMAIL: z.email().optional(),
    SEED_EDITOR_PASSWORD: z.string().min(12).max(128).optional(),
    CLOUDINARY_CLOUD_NAME: optionalNonEmpty,
    CLOUDINARY_API_KEY: optionalNonEmpty,
    CLOUDINARY_API_SECRET: optionalNonEmpty,
    CLOUDINARY_FOLDER: folderSchema,
    MAIL_TRANSPORT: z.enum(['file', 'smtp']).default('file'),
    SMTP_URL: optionalUrl,
    MAIL_FROM: optionalEmail('no-reply@example.com'),
    CONTACT_CORPORATE_EMAIL: optionalEmail('info@example.com'),
    CONTACT_VOLUNTEER_EMAIL: optionalEmail('voluntarios@example.com'),
    CONTACT_DONATION_EMAIL: optionalEmail('donaciones@example.com'),
    PUBLIC_SITE_URL: publicSiteUrlSchema,
    SETTINGS_ENCRYPTION_KEY: settingsEncryptionKeySchema,
    MERCADOPAGO_ACCESS_TOKEN: optionalNonEmpty,
  })
  .passthrough()
  .superRefine((env, context) => {
    if (env.NODE_ENV === 'test' && !env.TEST_DATABASE_URL) {
      context.addIssue({
        code: 'custom',
        message: 'TEST_DATABASE_URL is required when NODE_ENV is test',
      });
    }

    if (env.NODE_ENV !== 'test' && !env.DATABASE_URL) {
      context.addIssue({
        code: 'custom',
        message: 'DATABASE_URL is required',
      });
    }

    if (Boolean(env.SEED_EDITOR_EMAIL) !== Boolean(env.SEED_EDITOR_PASSWORD)) {
      context.addIssue({
        code: 'custom',
        message:
          'SEED_EDITOR_EMAIL and SEED_EDITOR_PASSWORD must be set together',
      });
    }

    if (env.NODE_ENV !== 'test') {
      for (const name of [
        'CLOUDINARY_CLOUD_NAME',
        'CLOUDINARY_API_KEY',
        'CLOUDINARY_API_SECRET',
      ] as const) {
        if (!env[name]) {
          context.addIssue({
            code: 'custom',
            path: [name],
            message: `${name} es obligatorio fuera del entorno de pruebas`,
          });
        }
      }

      if (!env.SETTINGS_ENCRYPTION_KEY) {
        context.addIssue({
          code: 'custom',
          path: ['SETTINGS_ENCRYPTION_KEY'],
          message:
            'SETTINGS_ENCRYPTION_KEY es obligatorio fuera del entorno de pruebas',
        });
      }
    }
    if (
      env.NODE_ENV === 'production' &&
      /change[-_]?me|changethis|placeholder/i.test(env.SEED_ADMIN_PASSWORD)
    ) {
      context.addIssue({
        code: 'custom',
        message: 'SEED_ADMIN_PASSWORD must not be a placeholder in production',
      });

    }

    if (env.MAIL_TRANSPORT === 'smtp' && !env.SMTP_URL) {
      context.addIssue({
        code: 'custom',
        path: ['SMTP_URL'],
        message: 'SMTP_URL es obligatorio cuando MAIL_TRANSPORT es smtp',
      });
    }

    if (env.SMTP_URL && !/^smtps?:\/\//.test(env.SMTP_URL)) {
      context.addIssue({
        code: 'custom',
        path: ['SMTP_URL'],
        message: 'SMTP_URL debe usar el esquema smtp:// o smtps://',
      });
    }

    if (env.NODE_ENV === 'production') {
      if (env.MAIL_TRANSPORT !== 'smtp') {
        context.addIssue({
          code: 'custom',
          path: ['MAIL_TRANSPORT'],
          message: 'MAIL_TRANSPORT debe ser smtp en producción',
        });
      }

      for (const name of [
        'SMTP_URL',
        'MAIL_FROM',
        'CONTACT_CORPORATE_EMAIL',
        'CONTACT_VOLUNTEER_EMAIL',
        'CONTACT_DONATION_EMAIL',
      ] as const) {
        if (!env[name]) {
          context.addIssue({
            code: 'custom',
            path: [name],
            message: `${name} es obligatorio en producción`,
          });
        }
      }

      for (const name of [
        'MAIL_FROM',
        'CONTACT_CORPORATE_EMAIL',
        'CONTACT_VOLUNTEER_EMAIL',
        'CONTACT_DONATION_EMAIL',
      ] as const) {
        if (/example\.(com|org)|change[-_]?me|placeholder/i.test(env[name])) {
          context.addIssue({
            code: 'custom',
            path: [name],
            message: `${name} no puede ser un valor de ejemplo en producción`,
          });
        }
      }

      if (/localhost|127\.0\.0\.1|example\./i.test(env.PUBLIC_SITE_URL)) {
        context.addIssue({
          code: 'custom',
          path: ['PUBLIC_SITE_URL'],
          message:
            'PUBLIC_SITE_URL no puede apuntar a localhost ni a un valor de ejemplo en producción',
        });
      }
    }
  });

export type Env = z.infer<typeof envSchema>;