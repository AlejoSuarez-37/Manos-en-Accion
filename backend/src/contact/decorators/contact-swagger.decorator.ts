import { applyDecorators } from '@nestjs/common';
import { ApiBody, ApiOperation, ApiResponse } from '@nestjs/swagger';

const emailProperty = {
    type: 'string',
    format: 'email',
    maxLength: 254,
    example: 'empresa@example.com',
};

const messageProperty = {
    type: 'string',
    minLength: 1,
    maxLength: 50000,
    example: 'Nos gustaría conversar sobre una alianza.',
};

export function ApiSendCorporateContact() {
    return applyDecorators(
        ApiOperation({
            summary: 'Enviar consulta corporativa',
            description:
                'Envía la consulta de una empresa, institución o aliado a la casilla corporativa de la ONG. El correo del remitente se usa como Reply-To.',
        }),
        ApiBody({
            description: 'Datos de la consulta corporativa',
            schema: {
                type: 'object',
                required: ['email', 'title', 'message'],
                properties: {
                    email: emailProperty,
                    title: {
                        type: 'string',
                        minLength: 1,
                        maxLength: 200,
                        example: 'Propuesta de alianza',
                    },
                    message: messageProperty,
                },
            },
        }),
        ApiResponse({
            status: 200,
            description: 'Correo enviado correctamente',
            schema: {
                type: 'object',
                properties: {
                    message: { type: 'string', example: 'Correo enviado correctamente' },
                },
            },
        }),
        ApiResponse({ status: 400, description: 'Datos inválidos o incompletos' }),
        ApiResponse({ status: 429, description: 'Demasiadas solicitudes' }),
        ApiResponse({ status: 502, description: 'Fallo al enviar el correo' }),
    );
}

export function ApiSendVolunteerApplication() {
    return applyDecorators(
        ApiOperation({
            summary: 'Enviar consulta de voluntariado',
            description:
                'Envía la consulta a la casilla de voluntariado de la ONG con el asunto predefinido "Consulta sobre Voluntariado". El correo del remitente se usa como Reply-To.',
        }),
        ApiBody({
            description: 'Datos de la postulación',
            schema: {
                type: 'object',
                required: ['email', 'message'],
                properties: {
                    email: {
                        ...emailProperty,
                        example: 'voluntario@example.com',
                    },
                    message: {
                        ...messageProperty,
                        example: 'Me gustaría colaborar con la organización.',
                    },
                },
            },
        }),
        ApiResponse({
            status: 200,
            description: 'Correo enviado correctamente',
            schema: {
                type: 'object',
                properties: {
                    message: { type: 'string', example: 'Correo enviado correctamente' },
                },
            },
        }),
        ApiResponse({ status: 400, description: 'Datos inválidos o incompletos' }),
        ApiResponse({ status: 429, description: 'Demasiadas solicitudes' }),
        ApiResponse({ status: 502, description: 'Fallo al enviar el correo' }),
    );
}

export function ApiSendDonationConsultation() {
    return applyDecorators(
        ApiOperation({
            summary: 'Enviar consulta sobre donaciones',
            description:
                'Envía la consulta a la casilla de donaciones de la ONG con el asunto predefinido "Consulta sobre Donaciones". El correo del remitente se usa como Reply-To.',
        }),
        ApiBody({
            description: 'Datos de la consulta de donaciones',
            schema: {
                type: 'object',
                required: ['email', 'message'],
                properties: {
                    email: {
                        ...emailProperty,
                        example: 'donante@example.com',
                    },
                    message: {
                        ...messageProperty,
                        example: 'Quisiera saber cómo realizar una donación.',
                    },
                },
            },
        }),
        ApiResponse({
            status: 200,
            description: 'Correo enviado correctamente',
            schema: {
                type: 'object',
                properties: {
                    message: { type: 'string', example: 'Correo enviado correctamente' },
                },
            },
        }),
        ApiResponse({ status: 400, description: 'Datos inválidos o incompletos' }),
        ApiResponse({ status: 429, description: 'Demasiadas solicitudes' }),
        ApiResponse({ status: 502, description: 'Fallo al enviar el correo' }),
    );
}