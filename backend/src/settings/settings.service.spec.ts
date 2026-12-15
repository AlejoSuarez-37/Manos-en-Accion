import { ConfigService } from '@nestjs/config';
import { Repository } from 'typeorm';
import { AppSetting } from './entities/app-setting.entity.js';
import { SettingsService } from './settings.service.js';

const KEY = Buffer.alloc(32, 2).toString('base64');
const USER_ID = '11111111-1111-1111-1111-111111111111';

describe('SettingsService', () => {
    let store: AppSetting[];
    let repository: {
        findOneBy: ReturnType<typeof vi.fn>;
        findOne: ReturnType<typeof vi.fn>;
        create: ReturnType<typeof vi.fn>;
        save: ReturnType<typeof vi.fn>;
    };
    let config: { get: ReturnType<typeof vi.fn> };
    let service: SettingsService;

    beforeEach(() => {
        store = [];
        repository = {
            findOneBy: vi.fn(
                async ({ key }: { key: string }) =>
                    store.find((setting) => setting.key === key) ?? null,
            ),
            findOne: vi.fn(
                async ({ where }: { where: { key: string } }) =>
                    store.find((setting) => setting.key === where.key) ?? null,
            ),
            create: vi.fn((input: Partial<AppSetting>) => ({
                ...input,
                updatedAt: new Date(),
            })),
            save: vi.fn(async (input: AppSetting) => {
                const existing = store.find(
                    (setting) => setting.key === input.key,
                );
                if (existing) {
                    Object.assign(existing, input, { updatedAt: new Date() });
                    return existing;
                }
                const created = Object.assign({} as AppSetting, input, {
                    updatedAt: new Date(),
                });
                store.push(created);
                return created;
            }),
        };
        config = {
            get: vi.fn((name: string) =>
                name === 'SETTINGS_ENCRYPTION_KEY' ? KEY : undefined,
            ),
        };
        service = new SettingsService(
            repository as unknown as Repository<AppSetting>,
            config as unknown as ConfigService,
        );
    });

    it('guarda un valor secreto cifrado y lo devuelve descifrado', async () => {
        await service.set('mercadopago.accessToken', 'APP_USR-123', {
            secret: true,
            updatedBy: USER_ID,
        });

        expect(store).toHaveLength(1);
        expect(store[0].value).not.toContain('APP_USR-123');
        expect(store[0].isSecret).toBe(true);
        expect(store[0].updatedBy).toBe(USER_ID);
        await expect(service.get('mercadopago.accessToken')).resolves.toBe(
            'APP_USR-123',
        );
    });

    it('devuelve los valores no secretos tal cual se guardaron', async () => {
        await service.set('site.nombre', 'Manos en Acción');

        expect(store[0].value).toBe('Manos en Acción');
        expect(store[0].isSecret).toBe(false);
        await expect(service.get('site.nombre')).resolves.toBe(
            'Manos en Acción',
        );
    });

    it('devuelve null cuando la clave no existe', async () => {
        await expect(service.get('inexistente')).resolves.toBeNull();
    });

    it('actualiza una clave existente sin duplicarla', async () => {
        await service.set('mercadopago.accessToken', 'primero', {
            secret: true,
        });
        await service.set('mercadopago.accessToken', 'segundo', {
            secret: true,
        });

        expect(store).toHaveLength(1);
        await expect(service.get('mercadopago.accessToken')).resolves.toBe(
            'segundo',
        );
    });

    it('guarda y recupera múltiples valores no secretos', async () => {
        await service.setMany(
            [
                { key: 'contact.corporateEmail', value: 'info@example.com' },
                { key: 'contact.volunteerEmail', value: 'voluntarios@example.com' },
            ],
            { updatedBy: USER_ID },
        );

        expect(store).toHaveLength(2);
        expect(store.every((setting) => setting.isSecret === false)).toBe(true);
        expect(store.every((setting) => setting.updatedBy === USER_ID)).toBe(
            true,
        );
        await expect(
            service.getMany([
                'contact.corporateEmail',
                'contact.volunteerEmail',
                'inexistente',
            ]),
        ).resolves.toEqual({
            'contact.corporateEmail': 'info@example.com',
            'contact.volunteerEmail': 'voluntarios@example.com',
            inexistente: null,
        });
    });

    it('informa estado y fecha de actualización sin exponer el valor', async () => {
        await service.set('mercadopago.accessToken', 'APP_USR-123', {
            secret: true,
        });

        const status = await service.getStatus('mercadopago.accessToken');

        expect(status.configured).toBe(true);
        expect(status.updatedAt).toEqual(expect.any(String));
        expect(status).not.toHaveProperty('value');
    });

    it('falla al cifrar si la clave de entorno no está configurada', async () => {
        const withoutKey = {
            get: vi.fn(() => undefined),
        };
        const unconfigured = new SettingsService(
            repository as unknown as Repository<AppSetting>,
            withoutKey as unknown as ConfigService,
        );

        await expect(
            unconfigured.set('mercadopago.accessToken', 'x', { secret: true }),
        ).rejects.toThrow('SETTINGS_ENCRYPTION_KEY no está configurada');
    });
});
