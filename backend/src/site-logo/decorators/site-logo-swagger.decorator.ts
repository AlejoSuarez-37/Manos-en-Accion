import { applyDecorators } from '@nestjs/common';
import {
    ApiBody,
    ApiConsumes,
    ApiOperation,
    ApiResponse,
} from '@nestjs/swagger';

const imageBody = {
    description: 'Archivo de imagen del logo del sitio',
    schema: {
        type: 'object',
        required: ['image'],
        properties: {
            image: { type: 'string', format: 'binary' },
        },
    },
};

export function ApiGetSiteLogo() {
    return applyDecorators(
        ApiOperation({
            summary: 'Obtener el logo del sitio',
            description:
                'Devuelve el logo configurado. Si todavía no fue cargado, imageUrl y updatedAt llegan en null.',
        }),
        ApiResponse({
            status: 200,
            description: 'Logo del sitio obtenido correctamente',
        }),
    );
}

export function ApiCreateSiteLogo() {
    return applyDecorators(
        ApiOperation({
            summary: 'Cargar el logo del sitio',
            description:
                'Crea el registro único del logo. La imagen se sube a Cloudinary dentro de 1000x1000 conservando su proporción, sin recorte ni agrandado. Falla con 409 si ya existe.',
        }),
        ApiConsumes('multipart/form-data'),
        ApiBody(imageBody),
        ApiResponse({
            status: 201,
            description: 'Logo del sitio creado correctamente',
        }),
        ApiResponse({
            status: 400,
            description: 'Imagen faltante o demasiado grande',
        }),
        ApiResponse({ status: 401, description: 'No autenticado' }),
        ApiResponse({
            status: 403,
            description: 'Sin permisos para gestionar contenido',
        }),
        ApiResponse({
            status: 409,
            description: 'El logo del sitio ya fue cargado',
        }),
        ApiResponse({
            status: 415,
            description: 'Formato de imagen no permitido',
        }),
        ApiResponse({
            status: 502,
            description: 'Fallo al guardar la imagen en el almacenamiento',
        }),
    );
}

export function ApiUpdateSiteLogo() {
    return applyDecorators(
        ApiOperation({
            summary: 'Actualizar el logo del sitio',
            description:
                'Reemplaza la imagen del logo vigente por una nueva. Falla con 404 si el logo todavía no fue cargado.',
        }),
        ApiConsumes('multipart/form-data'),
        ApiBody(imageBody),
        ApiResponse({
            status: 200,
            description: 'Logo del sitio actualizado correctamente',
        }),
        ApiResponse({
            status: 400,
            description: 'Imagen faltante o demasiado grande',
        }),
        ApiResponse({ status: 401, description: 'No autenticado' }),
        ApiResponse({
            status: 403,
            description: 'Sin permisos para gestionar contenido',
        }),
        ApiResponse({
            status: 404,
            description: 'El logo del sitio todavía no fue cargado',
        }),
        ApiResponse({
            status: 415,
            description: 'Formato de imagen no permitido',
        }),
        ApiResponse({
            status: 502,
            description:
                'Fallo al guardar o eliminar la imagen en el almacenamiento',
        }),
    );
}

export function ApiDeleteSiteLogo() {
    return applyDecorators(
        ApiOperation({
            summary: 'Eliminar el logo del sitio',
            description:
                'Elimina el registro único del logo y su imagen de Cloudinary. Solo responde 204 si ambas operaciones terminan correctamente.',
        }),
        ApiResponse({
            status: 204,
            description: 'Logo del sitio eliminado correctamente',
        }),
        ApiResponse({ status: 401, description: 'No autenticado' }),
        ApiResponse({
            status: 403,
            description: 'Sin permisos para gestionar contenido',
        }),
        ApiResponse({
            status: 404,
            description: 'El logo del sitio todavía no fue cargado',
        }),
        ApiResponse({
            status: 502,
            description: 'Fallo al eliminar la imagen del almacenamiento',
        }),
    );
}
