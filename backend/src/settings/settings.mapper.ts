import {
    TRANSFER_SETTING_KEYS,
    type TransferSettingField,
} from './settings.keys.js';

export interface DonationTransferSettings {
    bankName: string | null;
    accountType: string | null;
    accountNumber: string | null;
    cbu: string | null;
    alias: string | null;
    legalName: string | null;
    cuit: string | null;
    holder: string | null;
    donarOnlineUrl: string | null;
    helpUrl: string | null;
}

export const TRANSFER_SETTING_KEY_LIST = Object.values(TRANSFER_SETTING_KEYS);

export function mapTransferSettings(
    values: Record<string, string | null>,
): DonationTransferSettings {
    const field = (name: TransferSettingField) =>
        toNullable(values[TRANSFER_SETTING_KEYS[name]]);

    return {
        bankName: field('bankName'),
        accountType: field('accountType'),
        accountNumber: field('accountNumber'),
        cbu: field('cbu'),
        alias: field('alias'),
        legalName: field('legalName'),
        cuit: field('cuit'),
        holder: field('holder'),
        donarOnlineUrl: field('donarOnlineUrl'),
        helpUrl: field('helpUrl'),
    };
}

export function toNullable(value: string | null | undefined): string | null {
    const trimmed = value?.trim();
    return trimmed ? trimmed : null;
}
