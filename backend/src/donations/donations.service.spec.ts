import { BadGatewayException, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SettingsService } from '../settings/settings.service.js';
import { DonationsService } from './donations.service.js';
import { MercadoPagoClient } from './mercado-pago.client.js';

describe('DonationsService', () => {
    let settings: { get: ReturnType<typeof vi.fn> };
    let config: { get: ReturnType<typeof vi.fn>; getOrThrow: ReturnType<typeof vi.fn> };
    let mercadoPago: { createPreference: ReturnType<typeof vi.fn> };
    let service: DonationsService;

    beforeEach(() => {
        settings = {
            get: vi.fn().mockResolvedValue('APP_USR-token-guardado'),
        };
        config = {
            get: vi.fn((name: string) =>
                name === 'MERCADOPAGO_ACCESS_TOKEN' ? undefined : undefined,
            ),
            getOrThrow: vi.fn((name: string) =>
                name === 'PUBLIC_SITE_URL' ? 'https://manos.org/' : undefined,
            ),
        };
        mercadoPago = {
            createPreference: vi.fn().mockResolvedValue({
                initPoint: 'https://mp.test/checkout',
                preferenceId: 'pref-123',
            }),
        };
        service = new DonationsService(
            settings as unknown as SettingsService,
            config as unknown as ConfigService,
            mercadoPago as unknown as MercadoPagoClient,
        );
    });

    it('crea la preferencia con el token guardado y devuelve init_point', async () => {
        const result = await service.createMercadoPagoPreference({ amount: 2500 });

        expect(settings.get).toHaveBeenCalledWith('mercadopago.accessToken');
        expect(mercadoPago.createPreference).toHaveBeenCalledWith(
            'APP_USR-token-guardado',
            expect.objectContaining({
                amount: 2500,
                externalReference: expect.any(String),
                backUrls: {
                    success: 'https://manos.org/donar/exito',
                    pending: 'https://manos.org/donar/pendiente',
                    failure: 'https://manos.org/donar/error',
                },
            }),
        );
        expect(result).toEqual({
            init_point: 'https://mp.test/checkout',
            preference_id: 'pref-123',
        });
    });

    it('usa el token de entorno cuando no hay token guardado', async () => {
        settings.get.mockResolvedValue(null);
        config.get.mockImplementation((name: string) =>
            name === 'MERCADOPAGO_ACCESS_TOKEN' ? 'ENV-TOKEN' : undefined,
        );

        await service.createMercadoPagoPreference({ amount: 1000 });

        expect(mercadoPago.createPreference).toHaveBeenCalledWith(
            'ENV-TOKEN',
            expect.any(Object),
        );
    });

    it('falla con 503 cuando no hay credenciales configuradas', async () => {
        settings.get.mockResolvedValue(null);

        await expect(
            service.createMercadoPagoPreference({ amount: 1000 }),
        ).rejects.toBeInstanceOf(ServiceUnavailableException);
        expect(mercadoPago.createPreference).not.toHaveBeenCalled();
    });

    it('traduce fallos del SDK a BadGateway sin filtrar secretos', async () => {
        mercadoPago.createPreference.mockRejectedValue(new Error('MP caído'));

        await expect(
            service.createMercadoPagoPreference({ amount: 1000 }),
        ).rejects.toBeInstanceOf(BadGatewayException);
    });
});
