import { applyDecorators } from '@nestjs/common';
import { ApiBody, ApiOperation, ApiQuery, ApiResponse } from '@nestjs/swagger';
import { newsCategories } from '../entities/news.entity.js';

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
    example: 'Institucional',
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
        'Devuelve las novedades institucionales para la vista pública y el panel. El query param category es opcional y filtra por categoría.',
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
    ApiResponse({
      status: 200,
      description: 'Noticias obtenidas correctamente',
    }),
    ApiResponse({ status: 400, description: 'Categoría inválida o término de búsqueda inválido' }),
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
        'Crea una novedad con título, cuerpo enriquecido, categoría, imagen y autor de la sesión. La fecha de publicación se genera automáticamente al crear. El HTML se sanitiza antes de guardarse.',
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
        'Actualiza los campos enviados. Si se adjunta una nueva imagen, reemplaza a la anterior. El cuerpo se sanitiza antes de guardarse. La fecha de publicación no se modifica.',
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
