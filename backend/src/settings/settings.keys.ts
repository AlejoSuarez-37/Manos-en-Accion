export const SETTING_KEYS = {
    mercadoPagoAccessToken: 'mercadopago.accessToken',
    whatsappPhone: 'site.whatsappPhone',
    corporateContactEmail: 'contact.corporateEmail',
    volunteerContactEmail: 'contact.volunteerEmail',
    donationContactEmail: 'contact.donationEmail',
    donationBankName: 'donations.bankName',
    donationAccountType: 'donations.accountType',
    donationAccountNumber: 'donations.accountNumber',
    donationCbu: 'donations.cbu',
    donationAlias: 'donations.alias',
    donationLegalName: 'donations.legalName',
    donationCuit: 'donations.cuit',
    donationHolder: 'donations.holder',
    donationDonarOnlineUrl: 'donations.donarOnlineUrl',
    donationHelpUrl: 'donations.helpUrl',
} as const;

export const TRANSFER_SETTING_KEYS = {
    bankName: SETTING_KEYS.donationBankName,
    accountType: SETTING_KEYS.donationAccountType,
    accountNumber: SETTING_KEYS.donationAccountNumber,
    cbu: SETTING_KEYS.donationCbu,
    alias: SETTING_KEYS.donationAlias,
    legalName: SETTING_KEYS.donationLegalName,
    cuit: SETTING_KEYS.donationCuit,
    holder: SETTING_KEYS.donationHolder,
    donarOnlineUrl: SETTING_KEYS.donationDonarOnlineUrl,
    helpUrl: SETTING_KEYS.donationHelpUrl,
} as const;

export type SettingKey = (typeof SETTING_KEYS)[keyof typeof SETTING_KEYS];
export type TransferSettingField = keyof typeof TRANSFER_SETTING_KEYS;
