import { decryptSettingValue, encryptSettingValue } from './settings-crypto.js';

const KEY = Buffer.alloc(32, 1).toString('base64');

describe('settings-crypto', () => {
    it('cifra y descifra un valor secreto', () => {
        const encrypted = encryptSettingValue('APP_USR-token-secreto', KEY);

        expect(encrypted.startsWith('v1:')).toBe(true);
        expect(encrypted).not.toContain('APP_USR-token-secreto');
        expect(decryptSettingValue(encrypted, KEY)).toBe(
            'APP_USR-token-secreto',
        );
    });

    it('genera cifrados distintos para el mismo valor', () => {
        const first = encryptSettingValue('mismo-valor', KEY);
        const second = encryptSettingValue('mismo-valor', KEY);

        expect(first).not.toBe(second);
        expect(decryptSettingValue(second, KEY)).toBe('mismo-valor');
    });

    it('rechaza un payload manipulado', () => {
        const parts = encryptSettingValue('valor', KEY).split(':');
        const tampered = [
            parts[0],
            parts[1],
            parts[2],
            Buffer.from('contenido-alterado').toString('base64'),
        ].join(':');

        expect(() => decryptSettingValue(tampered, KEY)).toThrow();
    });

    it('rechaza un formato desconocido', () => {
        expect(() => decryptSettingValue('texto-plano', KEY)).toThrow(
            'Formato de valor cifrado inválido',
        );
    });

    it('rechaza una clave de longitud incorrecta', () => {
        expect(() =>
            encryptSettingValue('valor', Buffer.alloc(16).toString('base64')),
        ).toThrow('La clave de cifrado debe tener 32 bytes');
    });
});
