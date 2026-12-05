# Convenciones de desarrollo

Reglas de escritura de código, pruebas y documentación para Manos en Acción. Se aplican a todo cambio nuevo y a toda refactorización que toque código existente. Los ejemplos reproducen el estilo ya presente en `backend/src/`.

## 1. Principios

1. La API es la fuente de verdad de las reglas de negocio; el frontend solo presenta y valida para experiencia de usuario (la validación del servidor siempre manda).
2. Controller delgado, service con la lógica, repositorio/TypeORM para persistencia.
3. Todo dato de entrada se valida con Zod; toda respuesta pública se construye explícitamente.
4. Un RF no se considera terminado sin tests, Swagger y documentación actualizada.
5. No se agrega dependencia nueva si NestJS ya ofrece un paquete de primera parte para esa función.

## 2. Estructura de un módulo backend

Para un módulo nuevo (`news`, `team`, `workshops`, `sponsors`, `banners`, `settings`, `donations`, `contact`):

```
backend/src/<modulo>/
├── entities/<entidad>.entity.ts             # @Entity + columnas TypeORM
├── <modulo>.module.ts                       # TypeOrmModule.forFeature + providers
├── <modulo>.controller.ts                   # rutas, @Public / @Can, HttpCode
├── <modulo>.service.ts                      # reglas de negocio
├── <modulo>.mapper.ts                       # toPublic<Entity> (patrón news/workshops)
├── <modulo>.service.spec.ts                 # tests unitarios
├── decorators/<modulo>-swagger.decorator.ts # ApiOperation + ApiResponse en español
└── <modulo>.module.ts (exports si otro módulo lo consume)
backend/src/schemas/<modulo>.schemas.ts       # esquemas Zod + tipos DTO
backend/src/migrations/<timestamp>-<Nombre>.ts
backend/test/<modulo>.e2e-spec.ts
```

No crear un `schemas/` por módulo: el patrón actual es un directorio único `src/schemas/` con un archivo por dominio. Los ejes de acción viven dentro de `src/workshops/` junto con los talleres, con su propio controller, service y decoradores.

## 3. Esquemas Zod y DTOs

```ts
import { z } from 'zod';
import { newsCategories } from '../news/entities/news.entity.js';

const titleSchema = z.string().trim().min(1).max(200);
const subtitleSchema = z.preprocess(
  (value) => (typeof value === 'string' && value.trim() === '' ? null : value),
  z.string().trim().min(1).max(300).nullable().optional(),
);

export const createNewsSchema = z.object({
  title: titleSchema,
  subtitle: subtitleSchema,
  bodyHtml: z.string().trim().min(1).max(50_000),
  category: z.enum(newsCategories),
});

export const updateNewsSchema = z
  .object({
    title: titleSchema.optional(),
    subtitle: subtitleSchema,
    bodyHtml: z.string().trim().min(1).max(50_000).optional(),
    category: z.enum(newsCategories).optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: 'Debe enviar al menos un campo',
  });

export const newsIdParamSchema = z.uuid();

export type CreateNewsDto = z.infer<typeof createNewsSchema>;
export type UpdateNewsDto = z.infer<typeof updateNewsSchema>;
```

Regla específica de noticias: `publishedAt` no se acepta en el body; lo genera el servidor. La imagen y el PDF no son campos Zod: llegan como archivos multipart y los valida `StorageService`.

Reglas:

- Nombre de esquema: `<accion><Entidad>Schema` (`createUserSchema`, `updateUserSchema`, `userIdParamSchema`).
- Tipo derivado: `<Accion><Entidad>Dto` con `z.infer`.
- Normalizar emails en el esquema con `z.preprocess` (ver `users.schemas.ts`) **y** en el servicio con `normalizeEmail`.
- Para actualizaciones parciales, exigir al menos un campo con `.refine(...)` (patrón de `updateUserSchema`).
- En parámetros de ruta usar `z.uuid()` para IDs; en montos usar `z.number().positive()` antes de llamar a Mercado Pago.
- No confiar en `Content-Type`: el pipe valida la forma del JSON; el tipo MIME de archivos se valida además en el service de storage.

## 4. Entidades

```ts
@Entity('news')
export class News {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 200 })
  title: string;

  @Column({ type: 'varchar', length: 300, nullable: true })
  subtitle?: string | null;

  @Column({ name: 'body_html', type: 'text' })
  bodyHtml: string;

  @Column({ name: 'published_at', type: 'timestamp' })
  publishedAt: Date;

  @Column({
    type: 'enum',
    enum: [...newsCategories],
    enumName: 'news_category',
  })
  category: NewsCategory;

  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'author_id' })
  author?: User | null;

  @Column({ name: 'image_key' })
  imageKey: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
```

- Tablas en `snake_case` plural; columnas en `snake_case` mediante `{ name: '...' }`.
- Enums de PostgreSQL se crean en la migración con `CREATE TYPE` y se mapean con `{ type: 'enum', enum: [...], enumName: '...' }`.
- Columnas sensibles: `select: false` y carga explícita con `addSelect` solo en el servicio que las necesita.
- El patrón actual de los módulos implementados (equipo, banners, sponsors, noticias, ejes y talleres) es **baja física**: sin columna `active`, se purga primero el archivo en Cloudinary y luego se elimina la fila. No se usa baja lógica todavía; si un RF futuro pide conservar historial, agregar `active` y documentar la excepción.
- Los archivos se guardan como clave de Cloudinary (`imageKey`, `pdfKey`; equivalentes al `public_id`), nunca como blob en PostgreSQL; la URL se obtiene con `getUrl`.

## 5. Services

- Inyección por constructor con `@InjectRepository(Entity)` y `private readonly` (estilo actual).
- Errores de negocio con excepciones de Nest: `BadRequestException`, `UnauthorizedException`, `ForbiddenException`, `NotFoundException`, `ConflictException`. Errores de integración externa: `BadGatewayException` (502).
- No devolver la entidad directamente si tiene campos sensibles; usar helpers `toPublic<Entity>` (patrón `toPublicUser`).
- Detectar violaciones de unicidad con `QueryFailedError` y `driverError.code === '23505'` → `ConflictException` (patrón existente).
- Las operaciones que afecten varias tablas (por ejemplo crear preferencia de pago + registrar donación) deben hacerse de forma consistente; si se usa transacción, documentarlo en `arquitectura.md`.
- Los seeders son idempotentes: buscar por email/clave antes de crear.

## 6. Controllers

Orden de decoradores recomendado (legibilidad; no cambia comportamiento):

```ts
@Post()
@HttpCode(201)
@imageUpload()
@ApiCreateNews()
@Can(ContentPolicy, 'manage')
create(
  @Body({ schema: createNewsSchema }) input: CreateNewsDto,
  @UploadedFile() file: Express.Multer.File | undefined,
  @CurrentUser('id') authorId: string,
) {
  return this.newsService.create(input, file, authorId);
}
```

- Toda ruta es `@Public()` (visitantes) o `@Can(Policy, 'accion')` (privada). `@Can.Anyone()` solo para "cualquier autenticado".
- Los endpoints públicos de contenido solo leen; las mutaciones siempre pasan por policies.
- Los IDs de parámetro se validan con `@Param('id', { schema: newsIdParamSchema })`.
- Códigos HTTP esperados:

| Situación | Código | Ejemplo |
|---|---|---|
| Lectura / actualización / envío de formulario | `200` | `GET /news`, `PATCH /news/:id`, `POST /api/contact/corporate` |
| Creación | `201` | `POST /news`, `POST /donations/preference`, subida de archivo |
| Baja / logout | `204` | `DELETE /news/:id`, `POST /auth/logout` |
| Validación / datos inválidos | `400` | ID no UUID, monto ≤ 0, taller sin eje |
| Sin credenciales / credenciales incorrectas | `401` | login inválido, sesión ausente o expirada |
| Sin permiso | `403` | editor accediendo a `/users` |
| No encontrado | `404` | recurso inexistente |
| Conflicto | `409` | email duplicado |
| Tipo de archivo no soportado | `415` | subir un `.docx` donde se espera PDF |
| Fallo de proveedor externo | `502` | Mercado Pago o SMTP caídos |

Los códigos anteriores son los que piden los RF; respetarlos aunque Nest tenga defaults distintos (por eso se usa `@HttpCode`).

## 7. Documentación Swagger

- Un archivo `decorators/<modulo>-swagger.decorator.ts` por módulo con funciones `Api<Accion><Entidad>()` que usen `applyDecorators`, `ApiOperation` y `ApiResponse`.
- Descripciones en español, indicando quién puede usar el endpoint y qué efectos tiene (por ejemplo: "cierra todas las sesiones del usuario").
- Declarar explícitamente los códigos de error relevantes de la tabla anterior.
- No documentar secretos ni valores de `.env`.
- Swagger se monta en `/docs` desde `main.ts`.

## 8. Autorización

- Las policies viven en `src/authorization/` y llevan `@Policy()`.
- Nombre de método: verbo + recurso (`manageEditors`, `manageDonationCredentials`, `manageSiteSettings`, `manage`).
- Toda policy nueva se registra en el array `policies` de `AuthorizationModule.forRoot(...)` en `app.module.ts`.
- Toda policy nueva tiene tests en `policies.spec.ts`: caso permitido, caso denegado y caso invitado (`null`).
- Regla actual: `admin` puede todo; `editor` solo contenido; visitante solo lectura pública y donaciones/contacto.

## 9. Migraciones y seeds

- Nombre: `<timestamp>-<PascalCase>.ts`, clase `<PascalCase><timestamp>` implementando `MigrationInterface`.
- `up()` y `down()` simétricos: si se crea un enum, `down()` lo elimina; si se crea una tabla con FK, respetar el orden de borrado.
- Registrar la clase en `migrations: [...]` de `app.module.ts`. `autoLoadEntities` no registra migraciones.
- Nunca editar una migración ya aplicada: crear una nueva.
- Los seeds de contenido de ejemplo (si los hay) deben ser idempotentes y no sobrescribir datos editados por la ONG.
- `synchronize` sigue en `false` en todos los entornos.

## 10. Subida de archivos

- Un único service de storage con interface conocida (`uploadImage`, `uploadPdf`, `delete`, `deleteRequired`, `getUrl`) y un adaptador de Cloudinary para no acoplar los módulos a su SDK.
- Validar en servidor: MIME real, tamaño máximo y nombre sanitizado. `uploadImage(file, rule)` devuelve `{ key, url }`; los PDF usan `uploadPdf(file, PDF_RULE)` como recurso `raw`. Responder `415` si el tipo no es permitido y `400` si está corrupto o excede el peso. Las credenciales de Cloudinary se leen solo de variables de entorno.
- Las reglas por módulo viven en `src/storage/image-rules.ts` (`TEAM_IMAGE_RULE`, `SPONSOR_IMAGE_RULE`, `BANNER_IMAGE_RULE`, `NEWS_IMAGE_RULE`, `WORKSHOP_IMAGE_RULE`, `FOCUS_AREA_IMAGE_RULE`, `PDF_RULE`).
- Para borrados visibles usar `deleteRequired()` (reintentos y `502` si falla); para rollback de una subida usar `delete()` best-effort para no tapar el error original.
- Los formularios muestran las dimensiones recomendadas y el formato antes de subir (RF-007), usando la misma tabla de reglas que el servidor.
- Nunca guardar el archivo dentro de `frontend/public` ni `backend/src`.

## 11. Frontend

- App Router. Por defecto componentes de servidor; `"use client"` solo donde haya interactividad (carrusel, fetch con estado, formularios, widget, panel).
- Estructura actual: `app/` (layout raíz, `(public)/` con landing, `/ejes/[id]` y `/noticias`, y `login|admin` directos con `/admin/banners`, `/admin/noticias`, `/admin/ejes`, `/admin/equipo` y `/admin/cuenta`), `components/` (secciones, layout, `news/`, detalle, `auth/` y `admin/`), `lib/` (cliente HTTP y tipos por dominio) y `test/` (Vitest/RTL, Playwright, fixtures y mocks). Las rutas de detalle público de noticias, aliados, donaciones, voluntariado y el resto de los módulos internos del panel siguen pendientes.
- Naming: `components/<Nombre>Section.tsx` para secciones de página (`BannersSection`, `NewsSection`, `FocusAreasSection`, `AboutSection`, `ContactSection`); `SiteHeader.tsx`/`SiteFooter.tsx` para layout; `FocusAreaDetail.tsx` para detalle; `components/news/` para piezas reutilizables del dominio (`NewsCard`, `NewsListItem`, `NewsFilters`, etc.); `components/admin/` y `components/auth/` para lo privado (ej. `BannersManager.tsx`, `NewsManager.tsx`, `NewsEditor.tsx`, `RichTextEditor.tsx`, `EjesManager.tsx`, `EjesEditor.tsx`, `EquipoManager.tsx`, `AccountManager.tsx`); `lib/<dominio>.ts` (`api.ts`, `auth.ts`, `banners.ts`, `news.ts`, `focus-areas.ts` con CRUD de ejes/talleres, `team.ts` con CRUD de equipo, `contact.ts`) con tipos `Public<Entity>` o `AuthUser`.
- Rutas públicas: viven bajo `app/(public)/` y comparten `app/(public)/layout.tsx`, que monta `SiteHeader` y `SiteFooter`. Las rutas privadas `/login` y `/admin` viven directamente bajo `app/` y no heredan ese layout, por lo que no necesitan CSS ni `usePathname` para ocultar el chrome. `/admin` redirige con `redirect()` de `next/navigation` a `/admin/banners`, el primer módulo del panel. No volver a montar header/footer en el layout raíz ni duplicarlos en layouts de sección.
- Cliente HTTP: usar `api<T>()` de `lib/api.ts`; la base sale de `NEXT_PUBLIC_API_URL` (nunca hardcodear `localhost`). El helper hace `trim()`, quita `/` final, envía `credentials: "include"` y lanza `ApiError` con `status`.
- Fetch en componentes client con `useEffect` y flag `cancelled` para evitar setState después de desmontar (patrón actual de las secciones).
- Estados obligatorios en secciones con datos: loading (skeleton), error y vacío. El detalle distingue 404 (`ApiError.status === 404`) de error genérico.
- Imágenes remotas: `next/image` + `images.remotePatterns` para `res.cloudinary.com`; no usar `<img>`.
- Textos de interfaz en español; `lang="es"` en el layout raíz; metadata real de la ONG.
- Links y CTA sin ruta usan `href="#"` como placeholder temporal y deben reemplazarse cuando exista la ruta. Hoy quedan así "Quiero donar" y "Sumarme"; "Noticias" apunta a `/noticias`, "Administración" a `/login`, "Banners" del sidebar a `/admin/banners`, "Noticias" del sidebar a `/admin/noticias`, "Ejes de Acción" del sidebar a `/admin/ejes`, "Miembros del Equipo" del sidebar a `/admin/equipo` y "Cuenta" a `/admin/cuenta`. “Configuración” sigue visible pero inerte (`aria-disabled`) y se renderiza solo cuando el rol de la sesión es `admin`; es el único botón inerte del panel. “Cuenta” está disponible para admin y editor y muestra el formulario de cambio de contraseña propia (`PATCH /auth/me/password`); en `/admin/cuenta` se mantiene la sesión actual y se revocan las demás. “Cerrar sesión” usa `POST /auth/logout`, tiene `cursor-pointer` y redirige a `/login` con `window.location.replace` (recarga completa) para limpiar el estado cliente que Cache Components preserva con `<Activity>`; no borrar la cookie desde el cliente.
- Panel de banners: el reordenamiento es local (drag & drop HTML5 o flechas) y se persiste solo al presionar “Guardar orden”, enviando `PATCH` secuenciales con `FormData('position')`; si falla, recargar la lista desde el servidor. La eliminación requiere seleccionar un banner y confirmar inline. Validar formato JPG/PNG/WebP y tamaño ≤5 MiB antes de subir y mostrar el recordatorio `1920x1080` (`16:9`).
- Panel de noticias: el editor usa una grilla 2x2 (imagen, contenido y dos previews en vivo), `RichTextEditor` basado en `contentEditable` (sin librerías nuevas) y validación local alineada a Zod. Al editar, la imagen es opcional y se conserva la actual; al crear es obligatoria. Las previews reutilizan `NewsCard`/`NewsListItem` y no inyectan HTML crudo: muestran título, subtítulo, categoría y `newsExcerpt(bodyHtml)`. El listado se pagina con `?page=`/`?limit=20` y la baja se confirma inline.
- Panel de ejes y talleres: una sola sección alterna con dos botones entre alta de eje y de taller (comparten la carga de imagen); el taller elige eje, admite `pdfName`/PDF opcional y descripción con `<textarea>` (texto plano, sin `RichTextEditor`, porque el backend guarda `varchar`). La edición replica el patrón de noticias (seleccionar y cargar en el editor) y la baja se confirma inline. Los ejes se muestran en una grilla de hasta 4 por fila, como en la landing, y se reordenan con flechas ←/→; los talleres de cada eje, con flechas ↑/↓. El orden se persiste solo con “Guardar orden”, enviando `PATCH` de `position` secuenciales (1..n por nivel); si falla, se recarga la lista. Un eje con talleres no se elimina (`409`). En la UI de este panel se muestra «programa» como sinónimo de «taller» (`Workshop`); es solo una etiqueta visible, no cambia el modelo ni la API.
- Panel de equipo: sigue el patrón de banners. Alta/edición arriba con `nombre`, `rol` e imagen (la **bio no se edita** desde el frontend: su columna se quitará del backend). La lista es una fila horizontal scrolleable de tarjetas selectables (`aria-pressed`) con drag & drop HTML5 + flechas ←/→, “Guardar orden” (`PATCH` de `position` secuenciales), “Editar seleccionado” y “Eliminar seleccionado” con confirmación inline. No hay botones de editar/eliminar por tarjeta.
- Formularios: validación client-side con las mismas reglas que Zod en backend, `trim()` antes de enviar, mensajes de error visibles, limpieza y confirmación de envío. Para contacto usar `sendCorporateContact()` de `lib/contact.ts` (`POST /api/contact/corporate`).
- Confirmación explícita antes de borrar equipo, sponsors o cualquier contenido (RF-002/RF-005).
- Accesibilidad: botones con nombre accesible, foco visible, contraste, `alt` en imágenes, `rel="noopener noreferrer"` en enlaces externos y `role="alert"`/`role="status"` para feedback de formularios.
- Widget de WhatsApp solo en el layout público, nunca en `/admin`.
- **Decisión cerrada en `develop`:** la sesión se guarda en una cookie HttpOnly del navegador (no en `localStorage`). El cliente HTTP usa `credentials: "include"`, el backend responde CORS solo para `CORS_ORIGIN` con `credentials: true` y valida el origen con `enableCsrfProtection`. No hay refresh token: ante `401` se vuelve a iniciar sesión.

## 12. Pruebas

### Unitarias

- Archivos `*.spec.ts` junto al código; Vitest con `globals: true`.
- Mocks con `vi.fn()` (nunca `jest.fn()`).
- Qué cubrir: policies (incluido `null`), helpers de normalización/sanitización, lógica de negocio del service con repositorios simulados, validaciones Zod relevantes.
- Ejemplo de nombre: `describe('NewsService')` → `it('rechaza una noticia sin categoría')`.

### E2E

- Archivos `test/*.e2e-spec.ts` con Supertest sobre `app.getHttpServer()`.
- Patrón existente: `beforeEach` compila `AppModule`, `afterEach` cierra la app; `PasswordHasher` se override con `logN: 10`.
- Requieren `TEST_DATABASE_URL`; `dropSchema: true` en modo test. No ejecutar e2e contra la base de desarrollo/producción.
- Para cada RF nuevo, al menos: caso exitoso con el código correcto, validación inválida (`400`), sin sesión (`401`), rol incorrecto (`403`) y no encontrado (`404`) cuando aplique. Las peticiones autenticadas se hacen con `request.agent(server)` tras `POST /auth/login`, no con headers `Bearer`.
- Para archivos: caso MIME inválido (`415`). Para donaciones/contacto: simular fallo del proveedor (`502`).

### Frontend

- Unitarios: `frontend/test/unit/**/*.spec.{ts,tsx}` con Vitest `globals: true`, Testing Library y jsdom. Nombres `*.spec.ts`/`*.spec.tsx`.
- Setup: `frontend/test/setup.ts` importa `@testing-library/jest-dom/vitest`, hace `cleanup()` y `vi.unstubAllGlobals()` después de cada test, y define `scrollIntoView` si falta.
- Config: `frontend/vitest.config.mts` usa `@vitejs/plugin-react`, `resolve.tsconfigPaths`, `environment: "jsdom"` y aliases de `next/image`/`next/link` a `test/mocks/`.
- E2E: `frontend/test/e2e/**/*.e2e-spec.ts` con Playwright/Chromium. `playwright.config.ts` levanta `npm run build && npm run start` y mockea la API con `test/fixtures/api.ts` (incluye CORS, `OPTIONS` y `mockAuthApi` para `/auth/login` + `/auth/me`); no requiere backend.
- Para E2E, scopear interacciones a la sección (`page.locator("#contacto")`) y evitar `getByRole("alert")` global: Next agrega `__next-route-announcer__` con `role="alert"` y produce strict mode violations.
- Comandos: `npm test`, `npm run test:watch`, `npm run test:e2e`, `npm run test:all`; la verificación completa suma `npm run lint` y `npm run build`.
- Cubrir al menos: render/estado inicial, carga exitosa, error, vacío, interacción principal, llamada al endpoint correcto y navegación. Los tests no deben depender de datos reales ni de red externa.

## 13. Checklist: Definition of Done

Un RF o tarea se cierra solo si:

- [ ] La entidad/migración (si aplica) está registrada y `down()` probado.
- [ ] Esquemas Zod y DTOs creados; ningún input sin validar.
- [ ] `@Public()` o `@Can(...)` explícito en cada ruta nueva.
- [ ] Códigos HTTP de la sección 6 respetados.
- [ ] Decorador Swagger en español con respuestas de error.
- [ ] Tests unitarios y e2e correspondientes, pasando con `TEST_DATABASE_URL` de test.
- [ ] `npm run lint`, `npm test`, `npm run test:e2e` y `npm run build` sin errores.
- [ ] Frontend (si aplica): `npm run lint`, `npm test`, `npm run test:e2e` y `npm run build`, consumo del endpoint real y estados de carga/error/vacío.
- [ ] Sin secretos ni valores de `.env` en el diff.
- [ ] `agents/estado-actual.md` y `agents/api.md` actualizados.
- [ ] Si hubo una decisión de producto nueva, registrada en `agents/arquitectura.md`.

## 14. Prohibiciones explícitas

- No editar `backend/AGENTS.md` ni `frontend/AGENTS.md`.
- No usar `synchronize: true`.
- No commitear `.env`, screenshots con credenciales ni cookies o contraseñas de ejemplo reales.
- No hardcodear URLs de producción, datos bancarios ni teléfonos: van en `site_settings`. Los correos de contacto configurables salen de variables de entorno (`CONTACT_CORPORATE_EMAIL`, `CONTACT_VOLUNTEER_EMAIL`) hasta que exista edición desde panel.
- No crear el panel de administración antes de que existan los endpoints que consume.
