import { applyDecorators } from '@nestjs/common';
import { ApiBody, ApiOperation, ApiResponse } from '@nestjs/swagger';

export function ApiGetMercadoPagoSettings() {
    return applyDecorators(
        ApiOperation({
            summary: 'Consultar credenciales de Mercado Pago',
            description:
                'Informa si la cuenta de Mercado Pago está configurada y cuándo se actualizó. Nunca devuelve el access token.',
        }),
        ApiResponse({
            status: 200,
            description: 'Estado de la configuración',
            schema: {
                type: 'object',
                properties: {
                    configured: { type: 'boolean' },
                    updatedAt: {
                        type: 'string',
                        format: 'date-time',
                        nullable: true,
                    },
                },
            },
        }),
        ApiResponse({ status: 401, description: 'No autenticado' }),
        ApiResponse({
            status: 403,
            description: 'Sin permisos para gestionar credenciales de donación',
        }),
    );
}

export function ApiUpdateMercadoPagoSettings() {
    return applyDecorators(
        ApiOperation({
            summary: 'Actualizar credenciales de Mercado Pago',
            description:
                'Guarda el access token de la cuenta de Mercado Pago cifrado en la base. El valor no vuelve a exponerse por la API.',
        }),
        ApiBody({
            schema: {
                type: 'object',
                required: ['accessToken'],
                properties: {
                    accessToken: {
                        type: 'string',
                        example: 'APP_USR-1234567890-123456-abcdef',
                    },
                },
            },
        }),
        ApiResponse({
            status: 200,
            description: 'Credenciales guardadas correctamente',
            schema: {
                type: 'object',
                properties: {
                    configured: { type: 'boolean', example: true },
                },
            },
        }),
        ApiResponse({ status: 400, description: 'Access token inválido' }),
        ApiResponse({ status: 401, description: 'No autenticado' }),
        ApiResponse({
            status: 403,
            description: 'Sin permisos para gestionar credenciales de donación',
        }),
    );
}
