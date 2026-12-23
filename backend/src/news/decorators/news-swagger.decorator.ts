import { applyDecorators } from '@nestjs/common';
import { ApiBody, ApiOperation, ApiQuery, ApiResponse } from '@nestjs/swagger';
import { newsCategories, newsTtls } from '../entities/news.entity.js';

const newsFields = {
  title: { type: 'string', example: 'Nueva noticia institucional' },
  subtitle: {
    type: 'string',
    nullable: true,
    example: 'Comunicado de la organización',
  },
  bodyHtml: { type: 'string', example: '<p>Contenido enriquecido</p>' },
  category: {
    type: 'string',
    enum: [...newsCategories],
    example: 'Eventos',
  },
  ttl: {
    type: 'string',
    enum: [...newsTtls],
    example: '6_months',
    description:
      'Tiempo de caducidad: 6_months, 12_months o indefinite (sin borrado automático). Por defecto 6_months.',
  },
};

const imageField = {
  image: { type: 'string', format: 'binary' },
};

export function ApiFindNews() {
  return applyDecorators(
    ApiOperation({
      summary: 'Listar noticias',
      description:
        'Devuelve las novedades institucionales paginadas para la vista pública y el panel. Los query params category y search son opcionales; page y limit controlan la paginación.',
    }),
    ApiQuery({
      name: 'category',
      required: false,
      enum: [...newsCategories],
      description: 'Categoría de la noticia',
    }),
    ApiQuery({
      name: 'search',
      required: false,
      type: 'string',
      description: 'Busca coincidencias parciales en el título o subtítulo de la noticia',
    }),
    ApiQuery({
      name: 'page',
      required: false,
      type: 'integer',
      example: 1,
      description: 'Número de página (por defecto 1)',
    }),
    ApiQuery({
      name: 'limit',
      required: false,
      type: 'integer',
      example: 10,
      description: 'Noticias por página (por defecto 10, máximo 20)',
    }),
    ApiResponse({
      status: 200,
      description: 'Noticias obtenidas correctamente',
    }),
    ApiResponse({
      status: 400,
      description:
        'Categoría inválida, término de búsqueda inválido o paginación inválida',
    }),
  );
}

export function ApiFindOneNews() {
  return applyDecorators(
    ApiOperation({
      summary: 'Obtener noticia por ID',
      description: 'Devuelve una noticia por su identificador.',
    }),
    ApiResponse({ status: 200, description: 'Noticia obtenida correctamente' }),
    ApiResponse({ status: 400, description: 'ID inválido' }),
    ApiResponse({ status: 404, description: 'Noticia no encontrada' }),
  );
}

export function ApiPreviewNews() {
  return applyDecorators(
    ApiOperation({
      summary: 'Previsualizar noticia',
      description:
        'Valida y sanitiza el cuerpo sin guardar ni subir imágenes. Permite mostrar el preview antes de publicar. La fecha de publicación se genera automáticamente.',
    }),
    ApiBody({
      description: 'Datos de la noticia a previsualizar',
      schema: {
        type: 'object',
        required: ['title', 'bodyHtml', 'category'],
        properties: newsFields,
      },
    }),
    ApiResponse({ status: 200, description: 'Vista previa normalizada' }),
    ApiResponse({ status: 400, description: 'Datos inválidos o cuerpo vacío' }),
    ApiResponse({ status: 401, description: 'No autenticado' }),
    ApiResponse({
      status: 403,
      description: 'Sin permisos para gestionar contenido',
    }),
  );
}

export function ApiCreateNews() {
  return applyDecorators(
    ApiOperation({
      summary: 'Crear noticia',
      description:
        'Crea una novedad con título, cuerpo enriquecido, categoría, imagen, autor de la sesión y tiempo de caducidad (ttl). La fecha de publicación se genera automáticamente al crear. El HTML se sanitiza antes de guardarse. El ttl puede ser 6_months (por defecto), 12_months o indefinite; según el valor se calcula expiresAt o se deja null (indefinido).',
    }),
    ApiBody({
      description: 'Datos de la noticia y archivo de imagen',
      schema: {
        type: 'object',
        required: ['title', 'bodyHtml', 'category', 'image'],
        properties: { ...newsFields, ...imageField },
      },
    }),
    ApiResponse({ status: 201, description: 'Noticia creada correctamente' }),
    ApiResponse({
      status: 400,
      description: 'Datos inválidos, cuerpo vacío o imagen demasiado grande',
    }),
    ApiResponse({ status: 401, description: 'No autenticado' }),
    ApiResponse({
      status: 403,
      description: 'Sin permisos para gestionar contenido',
    }),
    ApiResponse({ status: 415, description: 'Formato de imagen no permitido' }),
    ApiResponse({ status: 502, description: 'Fallo al guardar la imagen' }),
  );
}

export function ApiUpdateNews(method: 'PUT' | 'PATCH') {
  return applyDecorators(
    ApiOperation({
      summary: `${method === 'PUT' ? 'Actualizar' : 'Actualizar parcialmente'} noticia`,
      description:
        'Actualiza los campos enviados. Si se adjunta una nueva imagen, reemplaza a la anterior. El cuerpo se sanitiza antes de guardarse. La fecha de publicación no se modifica. Si se envía un ttl distinto al actual, el timer de caducidad se reinicia desde cero.',
    }),
    ApiBody({
      description: 'Campos a actualizar y, opcionalmente, una nueva imagen',
      schema: {
        type: 'object',
        properties: { ...newsFields, ...imageField },
      },
    }),
    ApiResponse({
      status: 200,
      description: 'Noticia actualizada correctamente',
    }),
    ApiResponse({
      status: 400,
      description: 'Datos inválidos, cuerpo vacío o imagen demasiado grande',
    }),
    ApiResponse({ status: 401, description: 'No autenticado' }),
    ApiResponse({
      status: 403,
      description: 'Sin permisos para gestionar contenido',
    }),
    ApiResponse({ status: 404, description: 'Noticia no encontrada' }),
    ApiResponse({ status: 415, description: 'Formato de imagen no permitido' }),
    ApiResponse({ status: 502, description: 'Fallo al guardar la imagen' }),
  );
}

export function ApiDeleteNews() {
  return applyDecorators(
    ApiOperation({
      summary: 'Eliminar noticia',
      description:
        'Elimina la noticia de PostgreSQL y su imagen de Cloudinary. Solo responde 204 si ambas operaciones terminan correctamente.',
    }),
    ApiResponse({
      status: 204,
      description: 'Noticia e imagen eliminadas correctamente',
    }),
    ApiResponse({ status: 400, description: 'ID inválido' }),
    ApiResponse({ status: 401, description: 'No autenticado' }),
    ApiResponse({
      status: 403,
      description: 'Sin permisos para gestionar contenido',
    }),
    ApiResponse({ status: 404, description: 'Noticia no encontrada' }),
    ApiResponse({ status: 502, description: 'Fallo al eliminar la imagen' }),
  );
}