# Contrato de API

Fuente de verdad para el frontend y para los agentes. **Sección 2 = endpoints que existen hoy. Sección 3 = propuesta no implementada.** No llames a los endpoints propuestos como si estuvieran disponibles.

## 1. Convenios generales

- Base URL local: `http://localhost:<PORT>` (backend; por defecto `3000`, usar `3001` si Next ocupa el `3000`).
- Swagger: `GET /docs` (UI generada por `@nestjs/swagger`).
- Formato: JSON. Las respuestas de error de Nest suelen tener `{ message, error, statusCode }`; no diseñes el frontend acoplado a un formato de validación Zod concreto.
- Autenticación: sesión en servidor representada por una cookie HttpOnly (`__Host-sid` en producción, `sid` en tests). No se envía `Authorization: Bearer`; el navegador reenvía la cookie con `credentials: "include"`.
- Inactividad `1d` y duración absoluta `7d` por defecto (`SESSION_IDLE_TTL` / `SESSION_ABSOLUTE_TTL`). No existe `POST /auth/refresh`.
- CORS: solo los orígenes listados en `CORS_ORIGIN` (separados por coma), con `credentials: true` y protección CSRF por origen confiable.
- Roles: `admin` y `editor`. Visitante = sin sesión.

### Matriz rápida de acceso

| Recurso | Visitante | Editor | Admin |
|---|---|---|---|
| Contenido público (lectura) | Sí | Sí | Sí |
| Donaciones y formularios de contacto | Sí | Sí | Sí |
| Gestión de contenido (noticias, equipo, talleres, etc.) | No | Sí | Sí |
| Gestión de usuarios | No | No | Sí |
| Configuración del sitio, datos de pago y correos | No | No | Sí |

## 2. Endpoints existentes (implementados)

| Método | Ruta | Acceso | Body / Params | Respuestas |
|---|---|---|---|---|
| `GET` | `/` | Público | — | `200` → texto `Hello World!` |
| `POST` | `/auth/login` | Público | `{ email, password }` | `200` → `{ id, email, name, role }` y cookie de sesión; `400`; `401`; `403` |
| `POST` | `/auth/logout` | Autenticado | — | `204` → cierra la sesión y limpia la cookie; `401`; `403` |
| `GET` | `/auth/me` | Autenticado | — | `200` → `{ id, email, name, role }`; `401` |
| `PATCH` | `/auth/me/password` | Autenticado | `{ currentPassword, newPassword }` | `200` → `{ message: 'Password updated' }`; `400`; `401` |
| `GET` | `/users` | Admin | — | `200` → array de usuarios públicos; `401`; `403` |
| `GET` | `/users/:id` | Admin | `id` UUID | `200`; `400`; `401`; `403`; `404` |
| `POST` | `/users` | Admin | `{ name, email, password, role?: 'editor' }` | `201`; `400`; `401`; `403`; `409` |
| `PATCH` | `/users/:id` | Admin | al menos uno de `{ name, email, password, role?: 'editor' }` | `200`; `400`; `401`; `403`; `404`; `409` |
| `DELETE` | `/users/:id` | Admin | `id` UUID | `204`; `400`; `401`; `403`; `404` |
| `POST` | `/users/:id/password/reset` | Admin | `id` UUID | `200` → `{ temporaryPassword }` (24 caracteres); `400`; `401`; `403`; `404` |
| `GET` | `/team-members` | Público | — | `200` → array de `{ id, position, name, role, bio, imageUrl }` ordenado por `position` |
| `GET` | `/team-members/:id` | `ContentPolicy.manage` | `id` UUID | `200`; `400`; `401`; `403`; `404` |
| `POST` | `/team-members` | `ContentPolicy.manage` | `multipart/form-data`: `name`, `role`, `bio?`, `image` | `201`; `400`; `401`; `403`; `415`; `502` |
| `PATCH` | `/team-members/:id` | `ContentPolicy.manage` | al menos uno de `{ name, role, bio, position }`; `image?` | `200`; `400`; `401`; `403`; `404`; `415`; `502` |
| `DELETE` | `/team-members/:id` | `ContentPolicy.manage` | `id` UUID | `204`; `400`; `401`; `403`; `404`; `502` |
| `GET` | `/banners` | Público | — | `200` → array de `{ id, position, imageUrl }` ordenado por `position` |
| `GET` | `/banners/:id` | `ContentPolicy.manage` | `id` UUID | `200`; `400`; `401`; `403`; `404` |
| `POST` | `/banners` | `ContentPolicy.manage` | `multipart/form-data`: `image` | `201`; `400`; `401`; `403`; `415`; `502` |
| `PATCH` | `/banners/:id` | `ContentPolicy.manage` | al menos `position` o `image` | `200`; `400`; `401`; `403`; `404`; `415`; `502` |
| `DELETE` | `/banners/:id` | `ContentPolicy.manage` | `id` UUID | `204`; `400`; `401`; `403`; `404`; `502` |
| `GET` | `/news` | Público | `?category=`, `?search=`, `?page=`, `?limit=` (máx. 20) opcionales | `200` → `{ items, total, page, limit, totalPages }` ordenado por `publishedAt` DESC; `400` filtros inválidos |
| `GET` | `/news/:id` | Público | `id` UUID | `200`; `400`; `404` |
| `POST` | `/news/preview` | `ContentPolicy.manage` | `{ title, subtitle?, bodyHtml, category }` (JSON) | `200` → vista previa normalizada con `publishedAt`; `400`; `401`; `403` |
| `POST` | `/news` | `ContentPolicy.manage` | `multipart/form-data`: `title`, `subtitle?`, `bodyHtml`, `category`, `image` | `201`; `400`; `401`; `403`; `415`; `502` |
| `PUT` | `/news/:id` | `ContentPolicy.manage` | al menos uno de `{ title, subtitle, bodyHtml, category }`; `image` opcional | `200`; `400`; `401`; `403`; `404`; `415`; `502` |
| `PATCH` | `/news/:id` | `ContentPolicy.manage` | igual que `PUT` | `200`; `400`; `401`; `403`; `404`; `415`; `502` |
| `DELETE` | `/news/:id` | `ContentPolicy.manage` | `id` UUID | `204`; `400`; `401`; `403`; `404`; `502` |
| `GET` | `/focus-areas` | Público | — | `200` → ejes ordenados por `position` con sus talleres (también por `position`); `400` |
| `GET` | `/focus-areas/:id` | Público | `id` UUID | `200`; `400`; `404` |
| `POST` | `/focus-areas` | `ContentPolicy.manage` | `multipart/form-data`: `name`, `description?`, `image` | `201`; `400`; `401`; `403`; `415`; `502` |
| `PATCH` | `/focus-areas/:id` | `ContentPolicy.manage` | al menos uno de `{ name, description, position }`; `image` opcional | `200`; `400`; `401`; `403`; `404`; `415`; `502` |
| `DELETE` | `/focus-areas/:id` | `ContentPolicy.manage` | `id` UUID | `204`; `400`; `401`; `403`; `404`; `409` si tiene talleres; `502` |
| `GET` | `/workshops` | Público | `?focusAreaId=` opcional | `200` → talleres ordenados por `position` dentro de su eje; `400` filtro inválido |
| `GET` | `/workshops/:id` | Público | `id` UUID | `200`; `400`; `404` |
| `POST` | `/workshops` | `ContentPolicy.manage` | `multipart/form-data`: `title`, `description`, `focusAreaId`, `pdfName?`, `image`, `pdf?` | `201`; `400`; `401`; `403`; `415`; `502` |
| `PATCH` | `/workshops/:id` | `ContentPolicy.manage` | al menos uno de `{ title, description, focusAreaId, pdfName, position }`; `image` y/o `pdf` opcionales | `200`; `400`; `401`; `403`; `404`; `415`; `502` |
| `DELETE` | `/workshops/:id/pdf` | `ContentPolicy.manage` | `id` UUID | `204` (desvincula el PDF); `400`; `401`; `403`; `404`; `502` |
| `DELETE` | `/workshops/:id` | `ContentPolicy.manage` | `id` UUID | `204`; `400`; `401`; `403`; `404`; `502` |
| `GET` | `/sponsors` | Público | `?category=` opcional | `200` → patrocinadores ordenados por `createdAt` DESC; `400` categoría inválida |
| `GET` | `/sponsors/:id` | `ContentPolicy.manage` | `id` UUID | `200`; `400`; `401`; `403`; `404` |
| `POST` | `/sponsors` | `ContentPolicy.manage` | `multipart/form-data`: `name`, `category`, `websiteUrl?`, `image` | `201`; `400`; `401`; `403`; `415`; `502` |
| `PATCH` | `/sponsors/:id` | `ContentPolicy.manage` | al menos un campo o `image` | `200`; `400`; `401`; `403`; `404`; `415`; `502` |
| `DELETE` | `/sponsors/:id` | `ContentPolicy.manage` | `id` UUID | `204`; `400`; `401`; `403`; `404`; `502` |
| `POST` | `/api/contact/corporate` | Público | `{ email, title, message }` | `200` → `{ message }`; `400`; `502` si falla el correo |
| `POST` | `/api/contact/volunteer` | Público | `{ email, message }` | `200` → `{ message }`; asunto fijo "Postulante a Voluntariado"; `400`; `502` |

### Consumo actual desde el frontend

- La landing consume sin sesión `GET /banners` (máximo 3 visibles), `GET /news?limit=3`, `GET /focus-areas`, `GET /focus-areas/:id`, `GET /team-members` y `POST /api/contact/corporate`.
- `/noticias` consume `GET /news` con `?search=`, `?category=` y `?page=` y muestra el listado paginado con `NewsListItem`.
- `/login` consume `POST /auth/login`; `/admin` consume `GET /auth/me` para validar la cookie de sesión antes de mostrar el panel. Un `401` en `/auth/me` redirige a `/login`.
- `/admin/banners` consume `GET /banners` para listar, `POST /banners` con `FormData('image')` para subir, `PATCH /banners/:id` con `FormData('position')` al guardar el orden y `DELETE /banners/:id` al eliminar. El panel envía un archivo por vez y conserva el orden local hasta que el usuario confirma “Guardar orden”.
- `/admin/noticias` consume `GET /news` paginado para el listado, `GET /news/:id` al editar, `POST /news` con `FormData(title, subtitle?, bodyHtml, category, image)` para crear, `PATCH /news/:id` con los mismos campos e imagen opcional para actualizar y `DELETE /news/:id` para eliminar. El editor usa un helper local que replica el excerpt del backend para las previews.
- `/admin/ejes` consume `GET /focus-areas` (ejes con talleres y `position`) para listar y editar en memoria; crea ejes con `POST /focus-areas` (`FormData(name, description?, image)`) y talleres con `POST /workshops` (`FormData(title, description, focusAreaId, pdfName?, image, pdf?)`); actualiza con `PATCH /focus-areas/:id` y `PATCH /workshops/:id` (incluye `position` para reordenar y `focusAreaId` para mover un taller de eje), elimina con `DELETE /focus-areas/:id` y `DELETE /workshops/:id` y desvincula el PDF con `DELETE /workshops/:id/pdf`. El orden se guarda con `PATCH` de `position` secuenciales (1..n) al presionar “Guardar orden”; un eje con talleres responde `409` al eliminarse.
- `/admin/cuenta` consume `PATCH /auth/me/password` con `{ currentPassword, newPassword }` para el cambio de contraseña propia de admin y editor; el cliente valida la repetición de la nueva contraseña pero no la envía. Un `401` se muestra como contraseña actual incorrecta y, al confirmar, la sesión actual se rota y se revocan las demás.
- `NEXT_PUBLIC_API_URL` define la base; en local se usa `http://localhost:3001`. El helper `lib/api.ts` envía `credentials: "include"` aunque los endpoints públicos no la necesiten y lanza `ApiError` con `status`.
- `/news` ya soporta `?limit=` (máximo 20) y paginación; `getLatestNews(3)` lo usa. `/banners` sigue sin límite y la landing trae todo y corta en cliente con `slice(0, 3)`.
- El filtro por categoría de `/news` se usa en `/noticias` y en el listado del panel; la landing solo muestra las últimas 3 sin filtro.
- `GET /focus-areas/:id` alimenta el detalle `/ejes/[id]`; `404` se muestra como “No encontramos este eje de acción”. El PDF del taller se abre directo con `pdfUrl`.
- `/admin/equipo` consume `GET /team-members` para listar y editar en memoria (incluye `position`); crea con `POST /team-members` (`FormData(name, role, image)`), actualiza con `PATCH /team-members/:id` (`FormData` con `name`/`role` e imagen opcional, o solo `position` para reordenar) y elimina con `DELETE /team-members/:id`. No envía `bio`: el formulario no la edita (la columna se quitará del backend más adelante). El orden se guarda con `PATCH` de `position` secuenciales (1..n) al presionar “Guardar orden”.
- `GET /team-members` alimenta `AboutSection`; `POST /api/contact/corporate` alimenta `ContactSection` con `{ email, title, message }`.
- Las respuestas se tipan en `lib/news.ts`, `lib/banners.ts`, `lib/focus-areas.ts` (incluye el CRUD de ejes y talleres y `position`), `lib/team.ts` (CRUD de equipo con `position`, sin `bio` en el input) y `lib/contact.ts`; cualquier cambio de contrato debe reflejarse allí.

Reglas observadas en los endpoints de usuarios:

- `role: 'admin'` se rechaza con `400` (`z.literal('editor')`).
- No se puede editar ni eliminar a otro admin ni a uno mismo.
- Cambiar la contraseña propia rota la sesión actual y cierra las demás; el reseteo administrativo y el cambio de clave de un editor cierran todas sus sesiones.
- Ninguna respuesta incluye `passwordHash`.

Reglas observadas en los endpoints de equipo:

- Todas las rutas de equipo comparten el prefijo `/team-members`: `GET /team-members` es público y el resto usa `@Can(ContentPolicy, 'manage')`, con `401`/`403` documentados en Swagger. No existe prefijo `/admin`.
- La foto se envía **en el mismo multipart** del alta/edición, en el campo `image`. No existe un endpoint `/uploads/images`.
- Se aceptan JPG, PNG y WebP con MIME detectado por contenido, hasta `5MiB`; el servidor aplica un límite duro de `10MiB` en multer como backstop.
- La URL pública se genera con transformación `1000x1000`, `crop: fill`, `gravity: face`, `quality: auto` y `fetch_format: auto` (supuesto RF-007: imagen `1:1`).
- En BD se guarda solo `image_key` (`public_id` de Cloudinary); las respuestas nunca incluyen `imageKey`, solo `imageUrl`.
- `GET /team-members` devuelve los miembros ordenados por `position ASC, createdAt ASC`.
- `POST /team-members` asigna `position = max(position) + 1` (el primero queda en `1`); `PATCH` acepta `position` para reordenar.
- `DELETE` es eliminación física sincrónica: primero se borra la imagen en Cloudinary (con `invalidate: true` y reintentos) y después la fila en PostgreSQL; tras el borrado decrementa en 1 las posiciones posteriores. Si Cloudinary falla, responde `502` y la fila permanece. La confirmación en UI queda pendiente de F2.
- `PATCH` con imagen nueva borra primero la imagen anterior; si ese borrado falla, responde `502` y la fila queda intacta. Si falla el guardado en BD, se limpia la imagen recién subida.
- Si falla la subida o el borrado en Cloudinary: `502`. Si el archivo falta, está corrupto o excede el peso: `400`. Si el tipo no es permitido: `415`.

Reglas observadas en los endpoints de banners:

- `GET /banners` es público y devuelve los banners ordenados por `position ASC, createdAt ASC`. No existe filtro por activos: el diseño acordado no incluye `active`.
- `POST /banners` no tiene campos de texto: la imagen va en el campo `image` del `multipart/form-data`. La posición se asigna automáticamente como `max(position) + 1` (la primera queda en `1`).
- `BANNER_IMAGE_RULE`: JPG/PNG/WebP detectados por contenido, hasta `5 MiB` y carpeta `banners`. La URL conserva las dimensiones originales: no aplica `width`/`height`, `crop` ni `gravity`; solo `quality: auto` y `fetch_format: auto`. `1920x1080` (`16:9`) se mantiene solo como recomendación visual.
- `PATCH /banners/:id` acepta `position` y/o una nueva imagen. Un `position` vacío (`''`) se transforma en ausencia y no modifica la fila; sin posición ni imagen responde `400`.
- `DELETE /banners/:id` borra primero la imagen en Cloudinary con `deleteRequired` (reintentos y `502` si falla) y después la fila en PostgreSQL; si falla la imagen, la fila permanece. Después del borrado, decrementa en 1 la posición de los banners que tenían una posición mayor; no renumera globalmente el carrusel.
- Las respuestas nunca incluyen `imageKey`, solo `imageUrl`.

Reglas observadas en los endpoints de noticias:

- `GET /news` y `GET /news/:id` son públicos; `POST /news/preview`, `POST /news`, `PUT/PATCH /news/:id` y `DELETE /news/:id` usan `@Can(ContentPolicy, 'manage')`.
- `GET /news` devuelve `{ items, total, page, limit, totalPages }`; acepta `?page=` (mínimo 1), `?limit=` (1–20, default 10), `?category=` y `?search=` (1–100). Los ítems del listado incluyen `excerpt` (texto plano de hasta 200 caracteres + `…`), mientras que `GET /news/:id` devuelve `bodyHtml` completo.
- El cuerpo HTML se sanitiza con `sanitize-html`: se permiten párrafos, encabezados, listas, negritas, cursivas, citas, código, `hr` y enlaces; se descartan `script`, `img`, atributos `on*` y esquemas de `href` distintos de `http`/`https`. Los enlaces quedan con `target="_blank"` y `rel="noopener noreferrer"`.
- Si el cuerpo queda vacío después de sanitizar responde `400`. `publishedAt` se genera en el servidor al crear o previsualizar y se ignora si el cliente lo envía; editar no cambia la fecha.
- El autor se toma de la sesión (`authorId`); `author_id` es opcional con `ON DELETE SET NULL`. Las respuestas nunca incluyen `imageKey` ni el objeto autor, solo `authorId`.
- `POST /news/preview` no persiste ni sube imágenes: devuelve `{ title, subtitle, bodyHtml, publishedAt, category }` normalizado.
- `NEWS_IMAGE_RULE`: JPG/PNG/WebP detectados por contenido, hasta `5 MiB`, carpeta `news` y URL `1200x630` con `crop: limit` (sin `gravity`).
- `PUT` y `PATCH` aceptan los mismos campos y una imagen opcional; al menos un campo es obligatorio (`400` si el body queda vacío). Si se adjunta imagen, se purga la anterior después de guardar.
- `DELETE /news/:id` purga primero la imagen en Cloudinary con `deleteRequired` y después la fila; si falla la imagen responde `502` y la fila permanece.

Reglas observadas en los endpoints de ejes y talleres:

- Las lecturas (`GET /focus-areas`, `GET /focus-areas/:id`, `GET /workshops`, `GET /workshops/:id`) son públicas; el resto usa `@Can(ContentPolicy, 'manage')`.
- `GET /focus-areas` devuelve los ejes ordenados por `position ASC` con sus talleres agrupados y ordenados por `position ASC`. `GET /workshops?focusAreaId=` filtra por eje y `400` si el UUID es inválido.
- `POST /focus-areas` asigna `position = max(position) + 1` global; `PATCH` acepta `position` para reordenar. Borrar un eje decrementa en 1 las posiciones posteriores.
- `POST /workshops` asigna `position = max(position) + 1` **dentro del mismo eje** (el primer taller de cada eje queda en `1`); `PATCH` acepta `position`. Borrar un taller decrementa en 1 solo las posiciones posteriores del mismo eje.
- El alta de taller exige `focusAreaId` válido (`400` si el eje no existe) e imagen obligatoria; el PDF es opcional. El `image` va en el multipart y `pdf` también, como archivo.
- `FOCUS_AREA_IMAGE_RULE` y `WORKSHOP_IMAGE_RULE`: JPG/PNG/WebP hasta `5 MiB`, carpetas `focus-areas` y `workshops`, URL `1000x1000` con `crop: limit`. `PDF_RULE`: `application/pdf` hasta `10 MiB`, carpeta `workshops/pdfs`, recurso `raw` de Cloudinary.
- Editar un taller permite reemplazar imagen y/o PDF; al reemplazar se purga el archivo anterior con `deleteRequired`. `DELETE /workshops/:id/pdf` desvincula el PDF sin borrar el taller (`404` si no tiene PDF).
- `DELETE /focus-areas/:id` responde `409` si el eje tiene talleres asociados (FK `RESTRICT`). Borrar un taller purga imagen y PDF y luego la fila; si falla Cloudinary, `502` y la fila permanece.
- En BD se guarda `image_key`, `pdf_key` y `pdf_name`; las respuestas exponen `imageUrl` y `pdfUrl`, nunca las claves.

Reglas observadas en los endpoints de sponsors:

- `GET /sponsors` es público y acepta `?category=` (`corporate_support` o `friend_organizations`); `GET /sponsors/:id` y todas las escrituras usan `@Can(ContentPolicy, 'manage')`.
- No existe columna `active`: el listado no filtra por activos y `DELETE` es baja física (purga la imagen y luego borra la fila).
- `SPONSOR_IMAGE_RULE`: JPG/PNG/WebP detectados por contenido, hasta `5 MiB`, carpeta `sponsors` y URL `1000x1000` con `crop: limit`.
- `websiteUrl` es opcional; un string vacío se normaliza a `null` y solo se aceptan esquemas `http`/`https`. `PATCH` exige al menos un campo o una imagen (`400` si no hay nada).
- Las respuestas devuelven `{ id, name, category, websiteUrl, imageUrl }`, nunca `imageKey`.

Reglas observadas en los endpoints de contacto:

- Ambos endpoints son públicos, usan JSON y responden `200` con `{ message: 'Correo enviado correctamente' }`.
- Corporativo: `{ email, title, message }`; `email` válido hasta 254, `title` 1–200 y `message` 1–50 000. El asunto del correo es el `title` y el `Reply-To` es el email del remitente.
- Voluntariado: `{ email, message }`; el asunto es siempre "Postulante a Voluntariado" y el `Reply-To` es el email del postulante.
- Los mensajes no se persisten en la base. El envío usa `MAIL_SENDER` (`MailModule`); si falla, responde `502`.
- Variables: `MAIL_TRANSPORT` (`file` o `smtp`), `MAIL_FROM`, `SMTP_URL` (si `smtp`), `CONTACT_CORPORATE_EMAIL` y `CONTACT_VOLUNTEER_EMAIL`. Con `file` se escribe en `backend/var/mail`.

### Esquemas de entrada

```ts
// login / changePassword (src/schemas/auth.schemas.ts)
loginSchema            = { email: z.email().max(254), password: z.string().min(1).max(4096) }
changePasswordSchema   = { currentPassword: z.string().min(1).max(4096),
                           newPassword: z.string().min(12).max(128) }

// users (src/schemas/users.schemas.ts)
createUserSchema       = { name: z.string().trim().min(1).max(120),
                           email: normalizado, password: z.string().min(12).max(128),
                           role: 'editor' (opcional) }
updateUserSchema       = igual, todo opcional con refine("al menos un campo")
userIdParamSchema      = z.uuid()

// equipo (src/schemas/team.schemas.ts)
createTeamMemberSchema = { name: 1..120, role: 1..120, bio?: 0..1000 }
updateTeamMemberSchema = todo opcional (incluye position: entero 1..100000; '' → undefined)
                         con refine("al menos un campo")
teamMemberIdParamSchema = z.uuid()

// banners (src/schemas/banners.schemas.ts)
updateBannerSchema      = { position?: entero positivo 1..100000; '' → undefined }
bannerIdParamSchema     = z.uuid()

// noticias (src/schemas/news.schemas.ts)
createNewsSchema        = { title: 1..200, subtitle?: 1..300 nullable ('' → null),
                            bodyHtml: 1..50000, category: enum newsCategories }
updateNewsSchema        = todo opcional con refine("al menos un campo")
listNewsQuerySchema     = { category?: enum newsCategories }
newsIdParamSchema       = z.uuid()
// publishedAt no forma parte del body: lo genera el servidor.

// ejes y talleres (src/schemas/workshops.schemas.ts)
createFocusAreaSchema   = { name: 1..120, description?: 0..1000 }
updateFocusAreaSchema   = todo opcional (incluye position: entero 1..100000; '' → undefined)
                          con refine("al menos un campo")
createWorkshopSchema    = { title: 1..200, description: 1..2000,
                            focusAreaId: z.uuid(), pdfName?: 1..120 }
updateWorkshopSchema    = todo opcional (incluye position: entero 1..100000; '' → undefined)
                          con refine("al menos un campo")
listWorkshopsQuerySchema = { focusAreaId?: z.uuid() }
focusAreaIdParamSchema  = z.uuid()
workshopIdParamSchema   = z.uuid()

// sponsors (src/schemas/sponsors.schemas.ts)
createSponsorSchema     = { name: 1..120, category: enum sponsorCategories,
                            websiteUrl?: URL http/https nullable ('' → null) }
updateSponsorSchema     = igual, todo opcional
listSponsorsQuerySchema = { category?: enum sponsorCategories }
sponsorIdParamSchema    = z.uuid()
```

### Ejemplos

```bash
# Login: guarda la cookie de sesión en un jar
curl -c cookies.txt -X POST http://localhost:3001/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"admin@manosenaccion.org","password":"AdminPassword123"}'

# Usuario actual
curl -b cookies.txt http://localhost:3001/auth/me

# Alta de editor (solo admin)
curl -b cookies.txt -X POST http://localhost:3001/users \
  -H 'Content-Type: application/json' \
  -d '{"name":"Nueva Editora","email":"editora@manosenaccion.org","password":"PasswordLarga123"}'

# Alta de miembro del equipo con foto (admin o editor)
curl -b cookies.txt -X POST http://localhost:3001/team-members \
  -F 'name=Ana Pérez' \
  -F 'role=Coordinadora' \
  -F 'bio=Breve biografía' \
  -F 'image=@/ruta/a/foto.jpg;type=image/jpeg'

# Cerrar sesión
curl -b cookies.txt -c cookies.txt -X POST http://localhost:3001/auth/logout

# Lista pública (sin sesión)
curl http://localhost:3001/team-members

# Reordenar un miembro del equipo
curl -b cookies.txt -X PATCH http://localhost:3001/team-members/<id> -F 'position=2'

# Alta de banner con imagen (admin o editor); la posición se asigna sola
curl -b cookies.txt -X POST http://localhost:3001/banners \
  -F 'image=@/ruta/a/banner.jpg;type=image/jpeg'

# Reordenar un banner y luego eliminarlo
curl -b cookies.txt -X PATCH http://localhost:3001/banners/<id> -F 'position=2'
curl -b cookies.txt -X DELETE http://localhost:3001/banners/<id>

# Lista pública del carrusel
curl http://localhost:3001/banners

# Previsualizar una noticia sin guardar (admin o editor)
curl -b cookies.txt -X POST http://localhost:3001/news/preview \
  -H 'Content-Type: application/json' \
  -d '{"title":"Nueva noticia","bodyHtml":"<p>Contenido</p>","category":"Institucional"}'

# Crear noticia con imagen (admin o editor); la fecha y el autor salen de la sesión
curl -b cookies.txt -X POST http://localhost:3001/news \
  -F 'title=Nueva noticia' \
  -F 'subtitle=Comunicado' \
  -F 'bodyHtml=<p>Contenido enriquecido</p>' \
  -F 'category=Institucional' \
  -F 'image=@/ruta/a/noticia.jpg;type=image/jpeg'

# Lista pública y filtro por categoría
curl http://localhost:3001/news
curl 'http://localhost:3001/news?category=Proyectos'

# Eje de acción y taller con PDF opcional
curl -b cookies.txt -X POST http://localhost:3001/focus-areas \
  -F 'name=Educación' -F 'image=@/ruta/a/eje.jpg;type=image/jpeg'
curl -b cookies.txt -X POST http://localhost:3001/workshops \
  -F 'title=Taller de lectura' \
  -F 'description=Encuentros semanales' \
  -F 'focusAreaId=<uuid-eje>' \
  -F 'image=@/ruta/a/taller.jpg;type=image/jpeg' \
  -F 'pdf=@/ruta/a/programa.pdf;type=application/pdf'

# Reordenar eje o taller (el taller se reordena dentro de su propio eje)
curl -b cookies.txt -X PATCH http://localhost:3001/focus-areas/<id> -F 'position=2'
curl -b cookies.txt -X PATCH http://localhost:3001/workshops/<id> -F 'position=2'

# Sponsor con logo y link opcional
curl -b cookies.txt -X POST http://localhost:3001/sponsors \
  -F 'name=Empresa Aliada' \
  -F 'category=corporate_support' \
  -F 'websiteUrl=https://example.org' \
  -F 'image=@/ruta/a/logo.png;type=image/png'

# Lista pública de sponsors filtrando por categoría
curl 'http://localhost:3001/sponsors?category=corporate_support'
```

> Los emails y contraseñas de ejemplo son los valores por defecto de `vitest.config.e2e.ts`, no credenciales de producción. Para probar Cloudinary de verdad, completar `CLOUDINARY_*` en `backend/.env`; los tests e2e usan un adaptador falso.

> Desde el navegador, las peticiones con sesión deben usar `credentials: "include"` y un `Origin` incluido en `CORS_ORIGIN`; el backend aplica protección CSRF sobre ese origen.

## 3. Endpoints propuestos (NO implementados)

Nomenclatura orientativa. Al implementarlos, confirmar en `plan-de-implementacion.md` y actualizar esta tabla moviéndola a la sección 2.

> Noticias (RF-001), ejes y talleres con PDF adjunto (RF-003/RF-004) y sponsors (RF-005) **ya están implementados** y figuran en la sección 2. Lo que queda acá son módulos todavía no implementados.

### Archivos y configuración (solo admin)

| Método | Ruta prevista | RF | Códigos clave |
|---|---|---|---|
| `POST` | `/uploads/images` | RF-007 | `201`, `400`, `415`; devuelve `{ key, url }` |
| `GET` | `/site-settings` | RF-009, RF-012, RF-013 | `200`; sin secretos |
| `PATCH` | `/site-settings` | RF-009, RF-012, RF-013 | `200`; `AdminPolicy.manageSiteSettings` |
| `PATCH` | `/site-settings/donation-credentials` | RF-009, RF-011 | `200`; `manageDonationCredentials` |

El storage de imágenes y PDF ya existe y usa `StorageService` + `StorageAdapter` con Cloudinary: el `public_id` es la `key` y la URL segura se construye con `getUrl`. `uploadImage()` y `uploadPdf()` (recurso `raw`) están implementados y los usan equipo, banners, noticias, ejes, talleres y sponsors; el PDF viaja en el multipart del taller. El endpoint genérico `/uploads/images` no es necesario para esos módulos. Las credenciales de Cloudinary no se exponen en la API ni en la documentación.

### Donaciones (público)

| Método | Ruta prevista | RF | Códigos clave |
|---|---|---|---|
| `POST` | `/donations/preference` | RF-008, RF-011 | `201` → `{ initPoint }`; `400` monto ≤ 0; `502` proveedor |
| `GET` | `/donations/:id` | RF-011 | `200`, `404` (confirmación del estado) |

Flujo de retorno de Mercado Pago: las URLs `success`, `failure` y `pending` deben apuntar a rutas del frontend que informen el resultado al donante (RF-011). No guardar datos de tarjeta en nuestra base. Los endpoints de contacto ya están implementados en la sección 2.

## 4. Contrato de login para el frontend

1. `POST /auth/login` con email y contraseña y `credentials: "include"`; la respuesta no trae tokens, el navegador guarda la cookie HttpOnly.
2. El navegador reenvía la cookie en cada llamada privada; no hay que construir cabeceras `Authorization`.
3. Ante `401`, cerrar la sesión local y pedir login nuevamente; no existe refresh automático.
4. `POST /auth/logout` al cerrar sesión.
5. `GET /auth/me` al cargar el panel para conocer el rol y mostrar u ocultar opciones de admin.

El frontend debe tratar el `403` como "sin permiso" (no reintentar login) y el `404` como "recurso inexistente".

## 5. Actualización de este archivo

Cada vez que un endpoint pase de propuesto a implementado:

1. Mover la fila a la sección 2 con sus códigos reales.
2. Agregar el ejemplo `curl` si es relevante.
3. Actualizar `estado-actual.md` con la misma información.
