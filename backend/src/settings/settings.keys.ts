export const SETTING_KEYS = {
    mercadoPagoAccessToken: 'mercadopago.accessToken',
} as const;

export type SettingKey = (typeof SETTING_KEYS)[keyof typeof SETTING_KEYS];
