import { applyDecorators } from '@nestjs/common';
import { ApiBody, ApiOperation, ApiResponse } from '@nestjs/swagger';

const missionVisionFields = {
    whoWeAre: {
        type: 'string',
        example:
            'Somos una Asoc. Civil Manos en Acción para el Desarrollo Social...',
    },
    mission: {
        type: 'string',
        example:
            'Es mejorar la calidad de vida de familias en situación de pobreza y vulnerabilidad...',
    },
    vision: {
        type: 'string',
        example:
            'Es lograr que todas las familias puedan desplegar su potencial...',
    },
};

export function ApiGetMissionVision() {
    return applyDecorators(
        ApiOperation({
            summary: 'Obtener quiénes somos, misión y visión',
            description:
                'Devuelve la información institucional vigente. Si todavía no fue cargada, cada campo llega en null.',
        }),
        ApiResponse({
            status: 200,
            description: 'Información institucional obtenida correctamente',
        }),
    );
}

export function ApiCreateMissionVision() {
    return applyDecorators(
        ApiOperation({
            summary: 'Cargar quiénes somos, misión y visión',
            description:
                'Crea el registro único de información institucional. Falla con 409 si ya existe.',
        }),
        ApiBody({
            description: 'Textos institucionales',
            schema: {
                type: 'object',
                required: ['whoWeAre', 'mission', 'vision'],
                properties: missionVisionFields,
            },
        }),
        ApiResponse({
            status: 201,
            description: 'Información institucional creada correctamente',
        }),
        ApiResponse({ status: 400, description: 'Datos inválidos' }),
        ApiResponse({ status: 401, description: 'No autenticado' }),
        ApiResponse({
            status: 403,
            description: 'Sin permisos para gestionar contenido',
        }),
        ApiResponse({
            status: 409,
            description: 'La información institucional ya fue cargada',
        }),
    );
}

export function ApiUpdateMissionVision() {
    return applyDecorators(
        ApiOperation({
            summary: 'Actualizar quiénes somos, misión y visión',
            description:
                'Actualiza los campos enviados. Falla con 404 si la información todavía no fue cargada.',
        }),
        ApiBody({
            description: 'Campos a actualizar',
            schema: {
                type: 'object',
                properties: missionVisionFields,
            },
        }),
        ApiResponse({
            status: 200,
            description: 'Información institucional actualizada correctamente',
        }),
        ApiResponse({
            status: 400,
            description: 'Datos inválidos o body vacío',
        }),
        ApiResponse({ status: 401, description: 'No autenticado' }),
        ApiResponse({
            status: 403,
            description: 'Sin permisos para gestionar contenido',
        }),
        ApiResponse({
            status: 404,
            description: 'La información institucional no fue cargada',
        }),
    );
}

export function ApiDeleteMissionVision() {
    return applyDecorators(
        ApiOperation({
            summary: 'Eliminar quiénes somos, misión y visión',
            description:
                'Elimina el registro único de información institucional. Falla con 404 si no existe.',
        }),
        ApiResponse({
            status: 204,
            description: 'Información institucional eliminada correctamente',
        }),
        ApiResponse({ status: 401, description: 'No autenticado' }),
        ApiResponse({
            status: 403,
            description: 'Sin permisos para gestionar contenido',
        }),
        ApiResponse({
            status: 404,
            description: 'La información institucional no fue cargada',
        }),
    );
}
