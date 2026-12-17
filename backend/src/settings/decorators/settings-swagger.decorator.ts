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

export function ApiGetAdminSettings() {
    return applyDecorators(
        ApiOperation({
            summary: 'Consultar la configuración del sitio',
            description:
                'Devuelve los correos receptores, el WhatsApp, los datos de transferencia y el estado de Mercado Pago. Nunca expone secretos.',
        }),
        ApiResponse({
            status: 200,
            description: 'Configuración obtenida correctamente',
        }),
        ApiResponse({ status: 401, description: 'No autenticado' }),
        ApiResponse({
            status: 403,
            description: 'Sin permisos para ver la configuración',
        }),
    );
}

export function ApiGetContactSettings() {
    return applyDecorators(
        ApiOperation({
            summary: 'Consultar correos receptores',
            description:
                'Devuelve las casillas configuradas para consultas corporativas, consultas de voluntariado y consultas sobre donaciones.',
        }),
        ApiResponse({
            status: 200,
            description: 'Correos obtenidos correctamente',
        }),
        ApiResponse({ status: 401, description: 'No autenticado' }),
        ApiResponse({
            status: 403,
            description: 'Sin permisos para ver los correos receptores',
        }),
    );
}

export function ApiUpdateContactSettings() {
    return applyDecorators(
        ApiOperation({
            summary: 'Actualizar correos receptores',
            description:
                'Guarda las casillas que reciben las consultas corporativas, las consultas de voluntariado y las consultas sobre donaciones.',
        }),
        ApiBody({
            schema: {
                type: 'object',
                required: ['corporateEmail', 'volunteerEmail', 'donationEmail'],
                properties: {
                    corporateEmail: {
                        type: 'string',
                        format: 'email',
                        example: 'info@manosenaccion.org',
                    },
                    volunteerEmail: {
                        type: 'string',
                        format: 'email',
                        example: 'voluntarios@manosenaccion.org',
                    },
                    donationEmail: {
                        type: 'string',
                        format: 'email',
                        example: 'donaciones@manosenaccion.org',
                    },
                },
            },
        }),
        ApiResponse({
            status: 200,
            description: 'Correos guardados correctamente',
        }),
        ApiResponse({ status: 400, description: 'Correo inválido' }),
        ApiResponse({ status: 401, description: 'No autenticado' }),
        ApiResponse({
            status: 403,
            description: 'Sin permisos para actualizar los correos receptores',
        }),
    );
}

export function ApiUpdateTransferSettings() {
    return applyDecorators(
        ApiOperation({
            summary: 'Actualizar datos de transferencia y medios alternativos',
            description:
                'Guarda los datos bancarios y los enlaces de Donar Online y Help que se muestran en la sección pública de donaciones.',
        }),
        ApiResponse({
            status: 200,
            description: 'Datos guardados correctamente',
        }),
        ApiResponse({ status: 400, description: 'Datos inválidos' }),
        ApiResponse({ status: 401, description: 'No autenticado' }),
        ApiResponse({
            status: 403,
            description: 'Sin permisos para actualizar los medios de donación',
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
