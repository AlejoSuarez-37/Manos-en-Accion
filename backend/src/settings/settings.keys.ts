export const SETTING_KEYS = {
    mercadoPagoAccessToken: 'mercadopago.accessToken',
    whatsappPhone: 'site.whatsappPhone',
} as const;

export type SettingKey = (typeof SETTING_KEYS)[keyof typeof SETTING_KEYS];
