import { Injectable } from '@nestjs/common';
import { MercadoPagoConfig, Preference } from 'mercadopago';

export interface DonationPreferenceInput {
    amount: number;
    externalReference: string;
    backUrls: {
        success: string;
        pending: string;
        failure: string;
    };
}

export interface DonationPreferenceResult {
    initPoint: string;
    preferenceId: string;
}

@Injectable()
export class MercadoPagoClient {
    async createPreference(
        accessToken: string,
        input: DonationPreferenceInput,
    ): Promise<DonationPreferenceResult> {
        const client = new MercadoPagoConfig({ accessToken });
        const preference = new Preference(client);
        const result = await preference.create({
            body: {
                items: [
                    {
                        id: 'donacion',
                        title: 'Donación - Manos en Acción',
                        quantity: 1,
                        unit_price: input.amount,
                        currency_id: 'ARS',
                    },
                ],
                back_urls: input.backUrls,
                auto_return: 'approved',
                external_reference: input.externalReference,
                statement_descriptor: 'MANOS EN ACCION',
            },
        });

        if (!result.init_point || !result.id) {
            throw new Error('Mercado Pago no devolvió el init_point');
        }

        return {
            initPoint: result.init_point,
            preferenceId: result.id,
        };
    }
}
