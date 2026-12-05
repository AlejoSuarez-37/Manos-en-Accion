import { applyDecorators } from '@nestjs/common';
import { ApiBody, ApiOperation, ApiResponse } from '@nestjs/swagger';

export function ApiCreateMercadoPagoPreference() {
    return applyDecorators(
        ApiOperation({
            summary: 'Crear preferencia de donación en Mercado Pago',
            description:
                'Genera una preferencia de Checkout Pro con el monto indicado y devuelve el init_point para redirigir al donante.',
        }),
        ApiBody({
            schema: {
                type: 'object',
                required: ['amount'],
                properties: {
                    amount: { type: 'number', example: 2000, minimum: 0.01 },
                },
            },
        }),
        ApiResponse({
            status: 200,
            description: 'Preferencia creada correctamente',
            schema: {
                type: 'object',
                properties: {
                    init_point: { type: 'string' },
                    preference_id: { type: 'string' },
                },
            },
        }),
        ApiResponse({
            status: 400,
            description: 'Monto inválido (debe ser numérico y mayor a cero)',
        }),
        ApiResponse({
            status: 502,
            description: 'No se pudo generar la preferencia de pago',
        }),
        ApiResponse({
            status: 503,
            description: 'Mercado Pago no está configurado',
        }),
    );
}
