import { applyDecorators } from '@nestjs/common';
import { ApiBody, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { socialLinkIcons } from '../entities/social-link.entity.js';

const nameField = {
  name: { type: 'string', example: 'YouTube' },
};

const urlField = {
  url: {
    type: 'string',
    format: 'uri',
    example: 'https://www.youtube.com/user/MANOSENACCIONARG',
  },
};

const iconField = {
  icon: {
    type: 'string',
    enum: [...socialLinkIcons],
    default: 'other',
    description:
      'Ícono de la red social. Si se omite al crear, se usa "other".',
  },
};

const positionField = {
  position: {
    type: 'integer',
    example: 2,
    description:
      'Posición de la red en el listado. Se asigna automáticamente al crear.',
  },
};

export function ApiFindSocialLinks() {
  return applyDecorators(
    ApiOperation({
      summary: 'Listar redes sociales',
      description:
        'Devuelve las redes sociales ordenadas por position y fecha de creación.',
    }),
    ApiResponse({
      status: 200,
      description: 'Redes sociales obtenidas correctamente',
    }),
  );
}

export function ApiFindOneSocialLink() {
  return applyDecorators(
    ApiOperation({
      summary: 'Obtener red social por ID',
      description: 'Devuelve una red social por su identificador.',
    }),
    ApiResponse({
      status: 200,
      description: 'Red social obtenida correctamente',
    }),
    ApiResponse({ status: 400, description: 'ID inválido' }),
    ApiResponse({ status: 401, description: 'No autenticado' }),
    ApiResponse({
      status: 403,
      description: 'Sin permisos para gestionar contenido',
    }),
    ApiResponse({ status: 404, description: 'Red social no encontrada' }),
  );
}

export function ApiCreateSocialLink() {
  return applyDecorators(
    ApiOperation({
      summary: 'Crear red social',
      description:
        'Crea una red social con nombre, URL e ícono. La posición se asigna como max(position) + 1.',
    }),
    ApiBody({
      description: 'Datos de la red social',
      schema: {
        type: 'object',
        required: ['name', 'url'],
        properties: { ...nameField, ...urlField, ...iconField },
      },
    }),
    ApiResponse({ status: 201, description: 'Red social creada correctamente' }),
    ApiResponse({ status: 400, description: 'Datos inválidos' }),
    ApiResponse({ status: 401, description: 'No autenticado' }),
    ApiResponse({
      status: 403,
      description: 'Sin permisos para gestionar contenido',
    }),
  );
}

export function ApiUpdateSocialLink() {
  return applyDecorators(
    ApiOperation({
      summary: 'Actualizar red social',
      description:
        'Actualiza los campos enviados, incluida la posición para reordenar el listado.',
    }),
    ApiBody({
      description: 'Campos a actualizar de la red social',
      schema: {
        type: 'object',
        properties: {
          ...nameField,
          ...urlField,
          ...iconField,
          ...positionField,
        },
      },
    }),
    ApiResponse({
      status: 200,
      description: 'Red social actualizada correctamente',
    }),
    ApiResponse({ status: 400, description: 'Datos inválidos' }),
    ApiResponse({ status: 401, description: 'No autenticado' }),
    ApiResponse({
      status: 403,
      description: 'Sin permisos para gestionar contenido',
    }),
    ApiResponse({ status: 404, description: 'Red social no encontrada' }),
  );
}

export function ApiDeleteSocialLink() {
  return applyDecorators(
    ApiOperation({
      summary: 'Eliminar red social',
      description:
        'Elimina una red social y decrementa en 1 la posición de las posteriores.',
    }),
    ApiResponse({
      status: 204,
      description: 'Red social eliminada correctamente',
    }),
    ApiResponse({ status: 400, description: 'ID inválido' }),
    ApiResponse({ status: 401, description: 'No autenticado' }),
    ApiResponse({
      status: 403,
      description: 'Sin permisos para gestionar contenido',
    }),
    ApiResponse({ status: 404, description: 'Red social no encontrada' }),
  );
}
