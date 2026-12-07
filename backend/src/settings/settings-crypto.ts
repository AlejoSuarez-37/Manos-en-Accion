import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';

const FORMAT_VERSION = 'v1';
const ALGORITHM = 'aes-256-gcm';
const KEY_BYTES = 32;
const IV_BYTES = 12;
const TAG_BYTES = 16;

const decodeKey = (keyBase64: string): Buffer => {
    const key = Buffer.from(keyBase64, 'base64');
    if (key.length !== KEY_BYTES) {
        throw new Error('La clave de cifrado debe tener 32 bytes');
    }
    return key;
};

export function encryptSettingValue(
    plaintext: string,
    keyBase64: string,
): string {
    const key = decodeKey(keyBase64);
    const iv = randomBytes(IV_BYTES);
    const cipher = createCipheriv(ALGORITHM, key, iv);
    const ciphertext = Buffer.concat([
        cipher.update(plaintext, 'utf8'),
        cipher.final(),
    ]);
    const tag = cipher.getAuthTag();

    return [
        FORMAT_VERSION,
        iv.toString('base64'),
        tag.toString('base64'),
        ciphertext.toString('base64'),
    ].join(':');
}

export function decryptSettingValue(
    payload: string,
    keyBase64: string,
): string {
    const parts = payload.split(':');
    if (parts.length !== 4 || parts[0] !== FORMAT_VERSION) {
        throw new Error('Formato de valor cifrado inválido');
    }

    const key = decodeKey(keyBase64);
    const iv = Buffer.from(parts[1], 'base64');
    const tag = Buffer.from(parts[2], 'base64');
    const ciphertext = Buffer.from(parts[3], 'base64');

    if (iv.length !== IV_BYTES || tag.length !== TAG_BYTES) {
        throw new Error('Parámetros de cifrado inválidos');
    }

    const decipher = createDecipheriv(ALGORITHM, key, iv);
    decipher.setAuthTag(tag);

    return Buffer.concat([
        decipher.update(ciphertext),
        decipher.final(),
    ]).toString('utf8');
}
