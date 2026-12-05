# Estado actual del proyecto

> Documento de verdad para agentes. Fecha de relevamiento: 2026-11-24.
> Objetivo: separar **lo que existe en el código** de **lo que solo está escrito en los requerimientos**.
> Actualización 2026-11-25: implementado el storage Cloudinary para imágenes y el backend de RF-002 (equipo).
> Actualización 2026-11-25 (develop): la autenticación pasó de JWT a sesiones persistentes con cookie HttpOnly; este documento refleja ese contrato.
> Actualización 2026-11-27: implementado el backend de RF-006 (banners del carrusel) con `BANNER_IMAGE_RULE` y `DELETE` físico de imagen y fila.
> Actualización 2026-11-30: implementados los backends de RF-001 (noticias con preview y sanitización), RF-003 (ejes y talleres), RF-004 (PDF adjunto de talleres) y RF-005 (sponsors).
> Actualización 2026-11-30 (frontend): implementada la landing pública con navbar, carrusel de banners y últimas 3 noticias consumiendo la API real; el panel y las demás vistas siguen pendientes.
> Actualización 2026-12-01: los banners se sirven con sus dimensiones originales, sin transformación de recorte; el ajuste visual `fill` se aplica en el frontend.
> Actualización 2026-12-02: landing pública completada con ejes/talleres y detalle, equipo, contacto corporativo, header/footer globales y suite de tests frontend (Vitest/RTL + Playwright). También quedó implementado el backend de contacto (RF-014/RF-015) en `develop`.
> Actualización 2026-12-03: equipo, ejes de acción y talleres ahora tienen `position` con la misma semántica que banners (`max + 1` al crear y compactación con `shiftPositionsAfter` al borrar). En talleres la posición es por eje de acción.
> Actualización 2026-12-03 (frontend): implementados el login minimalista (`/login`) y el shell inicial de `/admin` con guard de sesión por cookie y sidebar; el panel por rol y la gestión de contenido siguen pendientes.
> Actualización 2026-12-03 (frontend): el chrome público se movió a `app/(public)/layout.tsx`; `/login` y `/admin` viven directamente bajo `app/` y quedan sin navbar/footer. Se eliminó el hack CSS `:has`/`data-private-route`.
> Actualización 2026-12-03 (frontend): agregado el cierre de sesión desde el sidebar con `POST /auth/logout`; el botón redirige a `/login` con recarga completa (`window.location.replace`) para limpiar el estado preservado por Cache Components y muestra error si la petición falla.
> Actualización 2026-12-03 (frontend): implementado el panel de gestión de banners en `/admin/banners` (alta con vista previa, reordenamiento por drag & drop o flechas con “Guardar orden” y eliminación con confirmación); el sidebar ya enlaza a Banners para admin y editor. `/admin` redirige a `/admin/banners` para evitar la página en blanco. Se agregaron los botones inertes “Noticias”, “Ejes de Acción” y “Miembros del Equipo” en el sidebar, debajo de Banners y antes de Configuración.
> Actualización 2026-12-04 (frontend): agregada la pantalla `/admin/cuenta` con el formulario de cambio de contraseña propia (`PATCH /auth/me/password`), accesible desde el nuevo link “Cuenta” del sidebar para admin y editor. El botón “Cerrar sesión” ahora muestra cursor de mano al hacer hover. Se agregaron tests unitarios y E2E del flujo.
> Actualización 2026-12-04 (frontend): implementado el panel de noticias en `/admin/noticias`: listado paginado, alta con imagen, edición (`PATCH /news/:id`), baja con confirmación, editor de cuerpo con formato básico y vistas previas en vivo para la landing y `/noticias`. El sidebar ahora enlaza “Noticias”. Se extrajo `NewsCard` desde `NewsSection` y se agregaron tests unitarios/E2E.
> Actualización 2026-12-04 (frontend): implementado el panel de ejes y talleres en `/admin/ejes`. La sección superior alterna entre alta de eje y de taller (selector de eje, PDF opcional y párrafo) compartiendo la carga de imagen; la inferior muestra los ejes en una grilla de hasta 4 por fila (como la landing) y permite editar/eliminar ejes y talleres y reordenar ejes con flechas ←/→ y talleres con ↑/↓, guardando con “Guardar orden”. El sidebar enlaza “Ejes de Acción”. Se agregaron tests unitarios/E2E y `position` a los tipos de `lib/focus-areas.ts`.
> Actualización 2026-12-04 (frontend): implementado el panel de equipo en `/admin/equipo` (estilo banners): alta/edición arriba con imagen y fila horizontal de miembros abajo con selección, drag & drop + flechas ←/→, “Guardar orden”, “Editar seleccionado” y “Eliminar seleccionado”. El sidebar enlaza “Miembros del Equipo”. La bio no se edita desde el frontend (su columna se eliminará del backend más adelante).

## 1. Resumen ejecutivo

Manos en Acción es una web para una ONG, en el marco de una tesis. El entregable final debe ser funcional y **autogestionable por la ONG** sin intervención de los desarrolladores.

Hoy el proyecto tiene una API con autenticación, autorización por roles y gestión de usuarios **funcional y bien cubierta por tests**. Están implementados en backend RF-001 (noticias), RF-002 (equipo), RF-003 (ejes y talleres), RF-004 (PDF de talleres), RF-005 (sponsors y aliados), RF-006 (banners) sobre un storage Cloudinary común y RF-014/RF-015 (contacto por correo); RF-009 y RF-010 siguen parciales en el backend. El frontend ya tiene la landing pública completa (navbar, banners, últimas 3 noticias, ejes/talleres con detalle, equipo, contacto corporativo y footer), consumiendo la API real y con tests unitarios/E2E. El panel ya permite gestionar banners en `/admin/banners`, noticias en `/admin/noticias`, ejes/talleres en `/admin/ejes` y equipo en `/admin/equipo` (admin y editor). Faltan el detalle público de noticias, aliados y donaciones, el formulario público de voluntariado y el resto de los módulos del panel por rol (hoy existen login, el shell de `/admin` con guard de sesión y sidebar, la gestión de banners, noticias, ejes/talleres y equipo, y el cambio de contraseña), por lo que ningún RF está completo de punta a punta.

## 2. Matriz de requerimientos

Estado documentado = lo que dice `agents/requerimientos.md` (estados actualizados al 2026-12-02; los criterios `[x]` son redactados, no verificados). Estado real = lo que surge del código.

| RF | Módulo | Estado real | Evidencia / qué falta |
|---|---|---|---|
| RF-001 | Noticias | **Parcial (backend + landing + listado público + panel)** | `News`, migración `1795824000000-CreateNewsTables` y CRUD en `/news`: listado público paginado con `?category=`/`?search=` y orden por `publishedAt` DESC, detalle público, `POST /news/preview` (sanitiza sin persistir), alta multipart con imagen y autor de la sesión, `PUT/PATCH` y baja con purga de imagen. Categorías cerradas en el enum `news_category`. `publishedAt` lo genera el servidor. La landing muestra las últimas 3 noticias con imagen, categoría, fecha y excerpt (`NewsSection` + `NewsCard`, ancla `#noticias`) y `/noticias` tiene listado paginado con filtros. El panel `/admin/noticias` permite listar, crear, editar y eliminar con vista previa en vivo. Falta el detalle público de cada noticia. |
| RF-002 | Equipo | **Parcial (backend + landing + panel)** | `TeamMember`, migraciones y CRUD en `/team-members`: listado público ordenado por `position` y alta/edición/baja con `@Can(ContentPolicy, 'manage')` y foto multipart. `POST` asigna `position = max + 1`; `PATCH` permite reordenar; `DELETE` elimina fila e imagen de Cloudinary de forma sincrónica (`502` si falla la imagen) y compacta las posiciones posteriores. La landing muestra el equipo en `AboutSection` (`#quienes-somos`): grilla con hasta 4 integrantes y carrusel con más de 4. El panel `/admin/equipo` permite alta/edición/baja y reordenamiento (drag & drop + flechas) con selección, estilo banners. `bio` no se edita desde el frontend y su columna se eliminará del backend más adelante. |
| RF-003 | Talleres y ejes | **Parcial (backend + landing + panel)** | `FocusArea` y `Workshop` con migraciones y CRUD en `/focus-areas` y `/workshops`. Lecturas públicas agrupadas por eje, ordenadas por `position` y con filtro `?focusAreaId=`; escritura con `ContentPolicy.manage`. `POST` asigna `position = max + 1` (global en ejes y por eje en talleres); `PATCH` permite reordenar; `DELETE` compacta las posiciones posteriores (en talleres, solo del mismo eje). Eje obligatorio (`400` si no existe) y `409` al borrar un eje con talleres. La landing muestra `FocusAreasSection` (`#ejes-de-accion`) y el detalle en `/ejes/[id]` con talleres y scroll por hash. El panel `/admin/ejes` permite crear/editar/eliminar ejes y talleres (selector de eje, PDF opcional, imagen y párrafo) y reordenar ambos con flechas y “Guardar orden”. Falta solo la decisión pendiente sobre la columna `status`/historial. |
| RF-004 | Adjuntos PDF | **Parcial (backend + landing)** | El PDF viaja en el multipart del taller (`pdf` opcional, `PDF_RULE`: `application/pdf`, `≤10 MiB`, recurso `raw`). `DELETE /workshops/:id/pdf` lo desvincula; borrar el taller purga imagen y PDF. El detalle `/ejes/[id]` muestra “Descargar PDF” en nueva pestaña y el `pdfName` cuando existe. Falta el panel de carga/edición. |
| RF-005 | Marcas y patrocinadores | **Backend implementado** | `Sponsor` con enum `sponsor_category` (`corporate_support`, `friend_organizations`), `website_url` opcional y CRUD en `/sponsors`. Listado público con `?category=`; resto con `ContentPolicy.manage`. Sin columna `active`: baja física con purga de la imagen. Falta UI y confirmación de baja. |
| RF-006 | Carrusel de banner | **Parcial (backend + landing + panel)** | `Banner`, migración y CRUD en `/banners`: listado público ordenado por `position`, alta con imagen, PATCH de posición/imagen y baja física que purga Cloudinary y luego la fila (`502` si falla la imagen). Tras borrar, decrementa en 1 las posiciones posteriores a la eliminada. No hay columna `active`: la decisión cerrada es no activar/desactivar banners. La landing tiene carrusel con rotación automática (6 s) y manual (dots/flechas), muestra hasta 3 banners y adapta el layout a 1/2/3. El panel `/admin/banners` permite cargar un banner por vez con recordatorio 1920×1080, reordenar por drag & drop o flechas y guardar el orden explícitamente, y eliminar el banner seleccionado con confirmación. |
| RF-007 | Sanitización de imágenes | **Implementado en servidor (imágenes y PDF)** | `StorageService` valida MIME real, tamaño y nombre sanitizado; `StorageAdapter` con Cloudinary. Reglas: `TEAM`, `SPONSOR`, `BANNER`, `NEWS`, `WORKSHOP` y `FOCUS_AREA_IMAGE_RULE` + `PDF_RULE`. Falta reflejar dimensiones/formato en los formularios del frontend. |
| RF-008 | Visitantes y donaciones | No implementado (landing parcial) | Existe la landing pública con CTA "Quiero donar" y "Sumarme", pero sin flujo de donación. Ya hay secciones públicas de ejes/talleres, equipo y listado de noticias; faltan el detalle de noticias, aliados, donaciones y voluntariado. |
| RF-009 | Rol Administrador | **Parcial** | Hay `adminPolicy` con `manageEditors`, `manageDonationCredentials`, `manageContactEmails`, `manageSiteSettings`; CRUD de editores, seed admin, cambio de clave propia y reseteo administrativo que cierra sesiones. El frontend ya tiene login, el shell de `/admin` con guard de sesión y la pantalla `/admin/cuenta` para cambiar la contraseña propia. Faltan módulos del panel, gestión de usuarios, configuración de credenciales y datos de donación. |
| RF-010 | Rol Editor | **Parcial** | `ContentPolicy.manage()` permite admin/editor; endpoints de users devuelven `403` a editores; cambio de clave propio implementado y disponible en `/admin/cuenta` para admin y editor. El sidebar ya oculta “Configuración” a los editores (solo visible para admin). Falta el panel completo y la UI de gestión de contenido. |
| RF-011 | Mercado Pago | No implementado | `manageDonationCredentials` existe como política, pero no hay endpoint de preferencias ni credenciales configurables. |
| RF-012 | Medios de pago alternativos | No implementado | No hay configuración de CBU/alias/URLs; no hay botón de copiado. |
| RF-013 | WhatsApp flotante | No implementado | El número no es configurable; no hay widget. |
| RF-014 | Contacto empresarial | **Parcial (backend + landing)** | `POST /api/contact/corporate` público con `{ email, title, message }`, validación Zod, `Reply-To` del remitente y `502` si falla el correo. `ContactSection` (`#contacto`) envía el formulario, valida campos, muestra confirmación/error y limpia al enviar. Falta verificación con SMTP real/configuración de correos y el panel de settings. |
| RF-015 | Contacto voluntario | **Backend implementado** | `POST /api/contact/volunteer` público con `{ email, message }`, asunto fijo "Postulante a Voluntariado", `Reply-To` del postulante y `502` si falla el correo. Falta el formulario público de voluntariado. |

### Advertencia sobre `requerimientos.md`

- Los estados de cada RF se actualizaron el 2026-12-02 para reflejar el avance del backend de contacto y de la landing; la fuente de verdad sigue siendo este documento.
- **Todos los criterios de aceptación están marcados `[x]`**, pero esa marca significa "criterio redactado", no "criterio verificado".
- La sección **Requerimientos No Funcionales está vacía** (el archivo termina en el encabezado).
- Hay un criterio duplicado por una mala copia en RF-012 y comentarios en `diagramaDeEntidades.puml` que siguen abiertos.
- `documentacion/requerimientos.md` quedó deprecado; el documento mantenido es `agents/requerimientos.md`.
- Este documento no modifica los criterios originales; registra las inconsistencias como deuda técnica.

## 3. Inventario real del backend

### Endpoints existentes

| Método | Ruta | Acceso | Respuesta | Implementación |
|---|---|---|---|---|
| GET | `/` | Público (`@Public`) | `200` — texto `Hello World!` | `app.controller.ts` / `app.service.ts` |
| POST | `/auth/login` | Público | `200` — datos públicos del usuario más cookie de sesión HttpOnly; `400`; `401`; `403` si el origen no es confiable | `auth.controller.ts`, `auth.service.ts` |
| POST | `/auth/logout` | Autenticado (`@Can.Anyone()`) | `204` — cierra la sesión actual y limpia la cookie; sin cuerpo | `auth.controller.ts`, `SignInService` |
| GET | `/auth/me` | Autenticado (`@Can.Anyone()`) | `200` — `{ id, email, name, role }`; `401` | `auth.controller.ts` |
| PATCH | `/auth/me/password` | Autenticado | `200` — `{ message: 'Password updated' }`; rota la sesión actual y cierra las demás | `auth.service.ts` |
| GET | `/users` | Solo admin | `200` — lista sin `passwordHash` | `users.controller.ts` |
| GET | `/users/:id` | Solo admin | `200` / `400` UUID inválido / `404` | `users.controller.ts` |
| POST | `/users` | Solo admin | `201` / `400` / `409`; fuerza `role: 'editor'` | `users.service.ts` |
| PATCH | `/users/:id` | Solo admin | `200` / `400` / `403` / `404` / `409`; no permite editar admins ni a sí mismo; cierra las sesiones si cambia la clave | `users.service.ts` + `AdminPolicy` |
| POST | `/users/:id/password/reset` | Solo admin | `200` — contraseña temporal de 24 caracteres; cierra las sesiones del editor | `users.controller.ts` + `AdminPolicy` |
| DELETE | `/users/:id` | Solo admin | `204`; cierra las sesiones; no permite borrar admins | `users.service.ts` + `AdminPolicy` |
| GET | `/team-members` | Público (`@Public`) | `200` — todos los integrantes ordenados por `position`; única fuente de listado | `team-members.controller.ts` |
| GET | `/team-members/:id` | `ContentPolicy.manage` | `200` / `400` UUID inválido / `404` | `team-members.controller.ts` |
| POST | `/team-members` | `ContentPolicy.manage` | `201` / `400` / `415` / `502`; `multipart/form-data` con campo `image`; asigna `position = max + 1` | `team-members.service.ts` + `StorageService` |
| PATCH | `/team-members/:id` | `ContentPolicy.manage` | `200` / `400` / `404` / `415` / `502`; reemplaza foto si se adjunta y acepta `position` | `team-members.service.ts` + `StorageService` |
| DELETE | `/team-members/:id` | `ContentPolicy.manage` | `204`; borra fila e imagen y compacta las posiciones posteriores; `502` si falla Cloudinary | `team-members.service.ts` + `StorageService` |
| GET | `/banners` | Público (`@Public`) | `200` — banners ordenados por `position`; única fuente de listado público | `banners.controller.ts` |
| GET | `/banners/:id` | `ContentPolicy.manage` | `200` / `400` UUID inválido / `401` / `404` | `banners.controller.ts` |
| POST | `/banners` | `ContentPolicy.manage` | `201` / `400` / `401` / `415` / `502`; `multipart/form-data` con campo `image`; asigna `position = max + 1` | `banners.service.ts` + `StorageService` |
| PATCH | `/banners/:id` | `ContentPolicy.manage` | `200` / `400` / `401` / `404` / `415` / `502`; actualiza `position` y/o reemplaza imagen | `banners.service.ts` + `StorageService` |
| DELETE | `/banners/:id` | `ContentPolicy.manage` | `204`; borra imagen y fila y decrementa las posiciones posteriores; `502` si falla Cloudinary | `banners.service.ts` + `StorageService` |
| GET | `/news` | Público (`@Public`) | `200` — paginado `{ items, total, page, limit, totalPages }`, ordenado por `publishedAt` DESC; filtros `?category=` y `?search=`; `?limit=` máximo 20 | `news.controller.ts` |
| GET | `/news/:id` | Público (`@Public`) | `200` / `400` UUID inválido / `404` | `news.controller.ts` |
| POST | `/news/preview` | `ContentPolicy.manage` | `200` — vista previa normalizada; `400` cuerpo vacío; `401`; `403`; no persiste ni sube archivos | `news.service.ts` |
| POST | `/news` | `ContentPolicy.manage` | `201` / `400` / `401` / `403` / `415` / `502`; `multipart/form-data` con `image`; autor de la sesión y `publishedAt` automáticos | `news.service.ts` + `StorageService` |
| PUT | `/news/:id` | `ContentPolicy.manage` | `200` / `400` / `401` / `403` / `404` / `415` / `502`; no cambia `publishedAt` | `news.service.ts` + `StorageService` |
| PATCH | `/news/:id` | `ContentPolicy.manage` | igual que `PUT`; exige al menos un campo | `news.service.ts` + `StorageService` |
| DELETE | `/news/:id` | `ContentPolicy.manage` | `204`; purga imagen y luego fila; `502` si falla Cloudinary | `news.service.ts` + `StorageService` |
| GET | `/focus-areas` | Público (`@Public`) | `200` — ejes ordenados por `position` con talleres agrupados y ordenados por `position` | `focus-areas.controller.ts` |
| GET | `/focus-areas/:id` | Público (`@Public`) | `200` / `400` / `404` | `focus-areas.controller.ts` |
| POST | `/focus-areas` | `ContentPolicy.manage` | `201` / `400` / `401` / `403` / `415` / `502`; `multipart/form-data` con `image` obligatoria; asigna `position = max + 1` | `focus-areas.service.ts` + `StorageService` |
| PATCH | `/focus-areas/:id` | `ContentPolicy.manage` | `200` / `400` / `404` / `415` / `502`; reemplaza imagen si se adjunta y acepta `position` | `focus-areas.service.ts` + `StorageService` |
| DELETE | `/focus-areas/:id` | `ContentPolicy.manage` | `204`; `409` si tiene talleres; compacta posiciones posteriores; `502` si falla Cloudinary | `focus-areas.service.ts` + `StorageService` |
| GET | `/workshops` | Público (`@Public`) | `200` — talleres ordenados por `position` dentro de su eje; filtro `?focusAreaId=` | `workshops.controller.ts` |
| GET | `/workshops/:id` | Público (`@Public`) | `200` / `400` / `404` | `workshops.controller.ts` |
| POST | `/workshops` | `ContentPolicy.manage` | `201` / `400` eje inexistente / `401` / `403` / `415` / `502`; multipart con `image` obligatoria y `pdf` opcional; `position = max + 1` por eje | `workshops.service.ts` + `StorageService` |
| PATCH | `/workshops/:id` | `ContentPolicy.manage` | `200` / `400` / `404` / `415` / `502`; reemplaza imagen y/o PDF y acepta `position` | `workshops.service.ts` + `StorageService` |
| DELETE | `/workshops/:id/pdf` | `ContentPolicy.manage` | `204`; desvincula el PDF; `404` si no tiene; `502` si falla Cloudinary | `workshops.service.ts` + `StorageService` |
| DELETE | `/workshops/:id` | `ContentPolicy.manage` | `204`; purga imagen y PDF, compacta posiciones del mismo eje y luego fila; `502` si falla Cloudinary | `workshops.service.ts` + `StorageService` |
| GET | `/sponsors` | Público (`@Public`) | `200` — sponsors ordenados por `createdAt` DESC; filtro `?category=` | `sponsors.controller.ts` |
| GET | `/sponsors/:id` | `ContentPolicy.manage` | `200` / `400` / `401` / `403` / `404` | `sponsors.controller.ts` |
| POST | `/sponsors` | `ContentPolicy.manage` | `201` / `400` / `401` / `403` / `415` / `502`; multipart con `image` obligatoria | `sponsors.service.ts` + `StorageService` |
| PATCH | `/sponsors/:id` | `ContentPolicy.manage` | `200` / `400` sin campos ni imagen / `404` / `415` / `502` | `sponsors.service.ts` + `StorageService` |
| DELETE | `/sponsors/:id` | `ContentPolicy.manage` | `204`; purga imagen y luego fila; `502` si falla Cloudinary | `sponsors.service.ts` + `StorageService` |
| POST | `/api/contact/corporate` | Público (`@Public`) | `200` — `{ message: 'Correo enviado correctamente' }`; `400` si falla la validación; `502` si falla el envío | `contact.controller.ts` + `ContactService` + `MailModule` |
| POST | `/api/contact/volunteer` | Público (`@Public`) | `200` — mismo resultado; asunto fijo "Postulante a Voluntariado"; `400`; `502` | `contact.controller.ts` + `ContactService` + `MailModule` |

Swagger disponible en `/docs` (`main.ts`), con decoradores `ApiOperation`/`ApiResponse` en español. El alta y edición de equipo, banners, noticias, ejes, talleres y sponsors aparecen como `multipart/form-data` con archivo binario. Los endpoints de contacto usan JSON y no persisten mensajes en la base.

### Persistencia

- PostgreSQL con TypeORM; `autoLoadEntities: true`, `synchronize: false`, `migrationsRun: true`.
- En tests (`NODE_ENV=test`): usa `TEST_DATABASE_URL` y `dropSchema: true`.
- Migraciones: `1763740800000-CreateUsersTable.ts` → tabla `users` (id UUID, email único, name, password_hash, enum `user_role` con `editor`/`admin`); `1763740800001-CreateAuthSessionsTable.ts` → tabla `auth_sessions` (id, user_id, created_at, expires_at, last_active_at, mfa, metadata e índices); `1764153600000-CreateTeamMembersTable.ts` → tabla `team_members` (id UUID, name, role, bio nullable, image_key, active, created_at, updated_at); `1764240000000-DropTeamMemberActiveColumn.ts` → elimina `active` (baja física); `1795651200000-CreateSponsorsTable.ts` → tabla `sponsors` (name, enum `sponsor_category`, website_url nullable, image_key); `1795737600000-CreateBannersTable.ts` → tabla `banners` (id UUID, position integer, image_key, created_at, updated_at); `1795737600000-CreateFocusAreasTable.ts` → tabla `focus_areas` (name, description nullable, image_key); `1795737600001-CreateWorkshopsTable.ts` → tabla `workshops` (title, description, image_key, pdf_key/pdf_name nullable, focus_area_id FK `RESTRICT`); `1795824000000-CreateNewsTables.ts` → enum `news_category` y tabla `news` (title, subtitle nullable, body_html, published_at, category, image_key, author_id FK `SET NULL`, timestamps, índice `category/published_at`); `1795910400000-AddPositionToTeamFocusAreasWorkshops.ts` → agrega `position` a `team_members`, `focus_areas` y `workshops` con backfill determinístico (equipo por `created_at` DESC, ejes por `name` ASC, talleres por `focus_area_id` + `created_at` DESC). TypeORM ordena las migraciones por timestamp, no por el orden del array.
- Reglas de archivos implementadas: `TEAM_IMAGE_RULE` (`1000x1000`, `fill`/`face`), `SPONSOR_IMAGE_RULE` (`1000x1000`, `limit`), `BANNER_IMAGE_RULE` (`banners`, sin recorte; `1920x1080` solo recomendación), `NEWS_IMAGE_RULE` (`1200x630`, `limit`), `WORKSHOP_IMAGE_RULE` y `FOCUS_AREA_IMAGE_RULE` (`1000x1000`, `limit`) y `PDF_RULE` (`application/pdf`, `≤10 MiB`, `raw`, carpeta `workshops/pdfs`). Todas usan JPG/PNG/WebP hasta 5 MiB salvo el PDF.
- La migración está registrada a mano en el array `migrations` de `app.module.ts`: **toda migración nueva debe agregarse allí**.
- Seed idempotente `UsersSeed` (`OnModuleInit`): crea admin desde `SEED_ADMIN_EMAIL`/`SEED_ADMIN_PASSWORD` y, si ambas variables están presentes, un editor.
- Normalización de email: `trim().normalize('NFC').toLowerCase()`. Contraseñas: 12–128 caracteres; el email hasta 254.

### Seguridad y configuración

- Sesiones persistentes en servidor (`auth_sessions`) con cookie HttpOnly: inactividad `1d` y duración absoluta `7d` por defecto (`SESSION_IDLE_TTL` / `SESSION_ABSOLUTE_TTL`). La cookie se llama `__Host-sid` cuando es `Secure` (producción) y `sid` en tests; es `SameSite=Lax` y se envía automáticamente con `credentials: include`.
- No hay access tokens ni refresh tokens: `POST /auth/login` devuelve solo los datos públicos del usuario y deja la cookie. `POST /auth/logout` no requiere cuerpo.
- `app.enableCsrfProtection({ trustedOrigins })` y CORS con `credentials: true` validan el origen de las peticiones con credenciales. Throttler: 10 intentos de login por IP/minuto y 5 por cuenta cada 15 minutos.
- Las sesiones se revocan al cerrar sesión, cambiar la contraseña propia (se rota la actual), restablecer una clave desde administración, modificar la clave de un editor o darlo de baja.
- `PasswordHasher` con rehash automático cuando es necesario.
- CORS: `CORS_ORIGIN` separado por comas, obligatorio.
- `ConfigModule.forRoot({ validationSchema: envSchema })` valida todas las variables al arrancar: `NODE_ENV`, `PORT`, `CORS_ORIGIN`, `SESSION_IDLE_TTL`, `SESSION_ABSOLUTE_TTL`, `DATABASE_URL`/`TEST_DATABASE_URL`, credenciales de seed, credenciales de Cloudinary y variables de correo. Ya no hay variables JWT.
- `.env` existe en local pero está ignoreado por Git; `.env.example` documenta solo nombres de variables. Cloudinary agrega `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` y `CLOUDINARY_FOLDER` (default `manos-en-accion`); obligatorias fuera de tests, opcionales en tests. Contacto agrega `MAIL_TRANSPORT` (`file` o `smtp`), `MAIL_FROM`, `SMTP_URL` (si usa SMTP), `CONTACT_CORPORATE_EMAIL` y `CONTACT_VOLUNTEER_EMAIL`; con `file` los correos se escriben en `backend/var/mail`.

### Pruebas

- Unitarias: `backend/src/**/*.spec.ts` (`policies.spec.ts`, `users.service.spec.ts`, `app.controller.spec.ts`, `storage.service.spec.ts`, `cloudinary-storage.adapter.spec.ts`, `image-rules.spec.ts`, `team-members.service.spec.ts`, `banners.service.spec.ts`, `sponsors.service.spec.ts`, `news.service.spec.ts`, `workshops.service.spec.ts`, `focus-areas.service.spec.ts`, `contact.service.spec.ts`, `contact.schemas.spec.ts`, `contact-mail.spec.ts`, `nestjs-mailer.adapter.spec.ts`), Vitest con `globals: true`.
- E2E: `backend/test/*.e2e-spec.ts`, Supertest + `TEST_DATABASE_URL`, `fileParallelism: false`, `dropSchema: true`. `vitest.config.e2e.ts` carga `.env` si existe y aplica valores de test por defecto. Incluye `news`, `workshops`, `sponsors`, `banners`, `team-members`, `users`, `auth` y `contact`.
- Las e2e de contenido (equipo, banners, noticias, talleres/ejes, sponsors) inyectan un `STORAGE_ADAPTER` falso: no contactan Cloudinary. Cubren `201`, `415`, `400` por tamaño, `502` en subida y en borrado, eliminación física y permisos. Las de noticias cubren además preview sin persistir, sanitización de HTML, autor desde sesión, fecha automática y rechazo de cuerpo vacío; las de talleres cubren PDF, `409` al borrar un eje con talleres, posiciones por eje y desvinculación del PDF; las de equipo y banners cubren la asignación y compactación de `position`; las de sponsors cubren categorías, URL opcional y limpieza con string vacío. Usan agentes de Supertest con la cookie de sesión del login.
- Las e2e de contacto reemplazan `MAIL_SENDER` por un mock: cubren envío corporativo con `Reply-To`, asunto fijo de voluntariado, `400` de validación y `502` cuando el proveedor falla.
- Las e2e sobre `PasswordHasher` usan `logN: 10` para no hacerlas lentas.

## 4. Inventario real del frontend

- Next `16.4.6`, React `19.3.0`, Tailwind `4.3.3` vía `@tailwindcss/turbopack`; tests con Vitest `^5.1.2`, Testing Library + jsdom y Playwright `^1.65.2` (Chromium).
- `next.config.ts`: `experimental.agentFeedback`, `cacheComponents`, `partialPrefetching`, regla Turbopack para CSS y `images.remotePatterns` para `res.cloudinary.com`.
- `app/layout.tsx`: `lang="es"`, metadata real ("Manos en Acción"), fuentes Geist, Geist Mono y Fraunces; solo estructura `html`/`body`, sin chrome público.
- `app/(public)/layout.tsx`: layout de páginas públicas; monta `SiteHeader`, el contenido y `SiteFooter`.
- `app/globals.css`: tokens de paleta (`--background`, `--foreground`, `--brand-blue`, `--brand-blue-dark`, `--tint`, `--muted`, `--line`, `--accent`, `--focus-areas`) y tipografías. El chrome se separa por route groups, sin reglas `:has` ni marcadores de ruta.
- `app/login/page.tsx`: `/login`, tarjeta minimalista centrada sin navbar/footer público; usa `LoginForm`.
- `app/admin/layout.tsx`: `/admin`; envuelve el panel con `AdminShell` (guard de sesión + sidebar), sin chrome público. `page.tsx` redirige a `/admin/banners` para que el panel no quede en blanco al entrar.
- `app/admin/banners/page.tsx`: `/admin/banners`; metadata propia y renderiza `BannersManager`; disponible para admin y editor.
- `app/admin/cuenta/page.tsx`: `/admin/cuenta`; metadata propia y renderiza `AccountManager`; disponible para admin y editor.
- `app/admin/noticias/page.tsx`: `/admin/noticias`; metadata propia y renderiza `NewsManager`; disponible para admin y editor.
- `app/admin/ejes/page.tsx`: `/admin/ejes`; metadata propia y renderiza `EjesManager`; disponible para admin y editor.
- `app/admin/equipo/page.tsx`: `/admin/equipo`; metadata propia y renderiza `EquipoManager`; disponible para admin y editor.
- `app/(public)/noticias/page.tsx`: listado público paginado de noticias con `Suspense`/`loading.tsx`, búsqueda, filtro por categoría, contador y redirección si la página pedida excede el total. Renderiza filas con `NewsListItem`.
- `app/(public)/page.tsx`: landing compuesta por `BannersSection`, `NewsSection` (`#noticias`), `FocusAreasSection` (`#ejes-de-accion`), `AboutSection` (`#quienes-somos`) y `ContactSection` (`#contacto`), separadas por divisores punteados.
- `app/(public)/ejes/[id]/page.tsx`: route dinámica del App Router con `Suspense` y `FocusAreaDetailSkeleton`; resuelve `params` y renderiza `FocusAreaDetail`.
- `components/SiteHeader.tsx`: navbar sticky con logo (`/logo.jpg`), links "Ejes de acción" → `/#ejes-de-accion`, "¿Quiénes somos?" → `/#quienes-somos`, "Contacto" → `/#contacto`, "Noticias" → `/noticias` y "Administración" → `/login`; CTA "Quiero donar" (`#`). El menú se muestra desde `lg`.
- `components/SiteFooter.tsx`: footer global con logo, nombre, email, teléfono y copyright.
- `components/BannersSection.tsx`: client component que hace `GET /banners`, muestra como máximo 3 banners (`slice(0, 3)`), rota automáticamente cada 6 s (pausa al hover), permite navegación manual con dots y flechas y muestra el contador. La imagen principal ocupa todo el ancho con relación `16:9`; no hay miniaturas. Usa `next/image` con `fill` y `objectFit: "cover"`. Incluye CTA "Quiero donar" y "Sumarme" (sin ruta todavía).
- `components/news/NewsSection.tsx`: client component que hace `GET /news` paginado, toma las últimas 3, muestra skeleton, error y vacío. Delega cada tarjeta en `NewsCard`.
- `components/news/NewsCard.tsx`: tarjeta presentacional de la landing (imagen de Cloudinary con fallback degradado, pill de categoría, fecha en español, título y subtítulo o `excerpt` del backend con `line-clamp-2`). Acepta `unoptimized` para previews con `blob:`.
- `components/news/NewsListItem.tsx`: fila presentacional del listado `/noticias`; acepta `compact` y `unoptimized` para reutilizarse en las previews del panel.
- `components/news/NewsBreadcrumb.tsx`, `NewsFilters.tsx` y `NewsPagination.tsx`: migas, filtros (búsqueda/categoría con `router`) y paginación del listado público `/noticias`.
- `components/FocusAreasSection.tsx`: `GET /focus-areas`; grilla 1/2/4 columnas; imagen, nombre y talleres enlazan a `/ejes/[id]`, los talleres con hash `#taller-<id>`; estados loading/error/vacío.
- `components/FocusAreaDetail.tsx`: `GET /focus-areas/:id`; skeleton, título/descripción, talleres con imagen y descripción, botón "Descargar PDF" (`target="_blank"`, `rel="noopener noreferrer"`) y `pdfName` opcionales; estados 404/error; scroll al hash cuando termina la carga.
- `components/FocusAreaDetailSkeleton.tsx`: skeleton del detalle.
- `components/AboutSection.tsx`: `GET /team-members`; con ≤4 integrantes muestra grilla adaptable; con >4 muestra carrusel con autoplay de 6 s, pausa en hover/focus, flechas, dots y cantidad visible según breakpoint (1/2/3/4).
- `components/ContactSection.tsx`: formulario corporativo con email/asunto/mensaje, `POST /api/contact/corporate`, trim, validación local, estado `sending/success/error`, `role="alert"`/`role="status"`, confirmación y limpieza de campos.
- `components/auth/LoginForm.tsx`: client component con email/contraseña, estados idle/submitting/error, mensajes en español, `POST /auth/login` y redirect a `/admin`; si `GET /auth/me` responde `200` al montar, redirige directo al panel.
- `components/admin/AdminShell.tsx`: client component que valida la sesión con `GET /auth/me`; `401` redirige a `/login`, error de red muestra reintento y, autenticado, renderiza `AdminSidebar` + contenido.
- `components/admin/BannersManager.tsx`: client component del panel de banners; carga `GET /banners`, sube una imagen por vez con validación local (JPG/PNG/WebP ≤5 MiB) y vista previa, reordena localmente por drag & drop HTML5 o flechas accesibles y envía `PATCH` de posición al presionar “Guardar orden”, y elimina el banner seleccionado con confirmación inline (`DELETE`). Distingue estados loading/error/vacío, muestra feedback `role="alert"`/`role="status"` y redirige a `/login` ante `401`.
- `components/admin/NewsManager.tsx`: client component de `/admin/noticias`; carga el listado paginado (`GET /news`), permite seleccionar una noticia para editar (`GET /news/:id`), eliminarla con confirmación (`DELETE`) y paginar; distingue loading/error/vacío, muestra feedback `role="alert"`/`role="status"` y redirige a `/login` ante `401`.
- `components/admin/NewsEditor.tsx`: formulario 2x2 (imagen, contenido, preview landing y preview `/noticias`); valida título/subtítulo/cuerpo/imagen, crea (`POST /news`) o actualiza (`PATCH /news/:id`) con `FormData`, mantiene la imagen actual si no se reemplaza, muestra feedback y redirige a `/login` ante `401`.
- `components/admin/RichTextEditor.tsx`: editor `contentEditable` con toolbar accesible para negrita, cursiva, subtítulos, párrafo y listas; emite HTML al formulario.
- `components/admin/EjesManager.tsx`: client component de `/admin/ejes`; carga `GET /focus-areas`, muestra los ejes en una grilla de hasta 4 por fila (como la landing) con sus talleres, permite editar/eliminar con confirmación inline y reordenar ejes con flechas ←/→ y talleres con flechas ↑/↓, guardando con “Guardar orden” (PATCH de `position` secuenciales); distingue loading/error/vacío, muestra feedback y redirige a `/login` ante `401`.
- `components/admin/EjesEditor.tsx`: formulario de alta/edición que alterna entre eje y taller (misma sección de imagen), con selector de eje, `pdfName`/PDF opcional y textarea de descripción; valida campos y archivos, crea/actualiza (`POST`/`PATCH` multipart), permite quitar el PDF y redirige a `/login` ante `401`.
- Nota de terminología: en la UI de `/admin/ejes` la palabra «programa» es sinónimo visible de «taller» (`Workshop`); el modelo, la API y la landing mantienen «talleres». Es solo una etiqueta de diseño.
- `components/admin/EquipoManager.tsx`: client component de `/admin/equipo`; carga `GET /team-members`, tiene alta/edición arriba (nombre, rol, imagen; sin `bio`) y una fila horizontal scrolleable de miembros abajo con selección, drag & drop HTML5 + flechas ←/→ y “Guardar orden” (PATCH de `position`), más “Editar seleccionado” y “Eliminar seleccionado” con confirmación inline; distingue loading/error/vacío, muestra feedback y redirige a `/login` ante `401`.
- `components/admin/AccountManager.tsx`: client component de `/admin/cuenta`; formulario con contraseña actual, nueva y repetición (validación local de 12–128 caracteres y coincidencia), envía `PATCH /auth/me/password`, distingue éxito, `401` de contraseña actual incorrecta, `400` y error genérico con `role="alert"`/`role="status"` y limpia los campos al guardar.
- `components/admin/AdminSidebar.tsx`: client component con sidebar azul `bg-brand-blue` de altura completa, “Volver a la página” (`/`), “Banners” como link a `/admin/banners`, “Noticias” como link a `/admin/noticias`, “Ejes de Acción” como link a `/admin/ejes`, “Miembros del Equipo” como link a `/admin/equipo`, “Configuración” inerte (`aria-disabled`) visible solo para `admin`, “Cuenta” como link a `/admin/cuenta` para admin y editor y “Cerrar sesión” (`POST /auth/logout`, con cursor de mano y error visible; redirección con recarga completa a `/login` vía `window.location.replace` para descartar el estado preservado por Cache Components).
- `lib/api.ts`: helper `api<T>(path, init)` con `NEXT_PUBLIC_API_URL` (default `http://localhost:3000`), `trim()`, quita `/` final, envía `credentials: "include"` y serializa JSON cuando el body no es `FormData`. `ApiError` conserva `status` para distinguir 404/401.
- `lib/banners.ts`: `PublicBanner`, `getBanners()`, `createBanner(file)` (`POST` multipart), `updateBannerPosition(id, position)` (`PATCH` multipart) y `deleteBanner(id)` (`DELETE`).
- `lib/news.ts`: `NewsCategory`, `PublicNews`, `PaginatedNews`, `NewsInput`, `getNews()` con `search`/`category`/`page`/`limit`, `getLatestNews(3)`, `getNewsById()`, `createNews()` (`POST` multipart), `updateNews()` (`PATCH` multipart, imagen opcional), `deleteNews()`, `newsExcerpt()` y `newsPageHref()`.
- `lib/focus-areas.ts`: `PublicFocusArea`/`PublicWorkshop` (con `position`), `FocusAreaInput`/`WorkshopInput`, `getFocusAreas()`, `getFocusArea(id)`, `createFocusArea()`, `updateFocusArea()` (incluye `position`), `deleteFocusArea()`, `createWorkshop()` (imagen + PDF opcional), `updateWorkshop()`, `deleteWorkshop()` y `deleteWorkshopPdf()`.
- `lib/team.ts`: `PublicTeamMember` (con `position`), `TeamMemberInput`, `getTeamMembers()`, `createTeamMember()` (multipart), `updateTeamMember()` (incluye `position` e imagen opcional) y `deleteTeamMember()`. El input no incluye `bio`.
- `lib/contact.ts`: `CorporateContactInput`, `ContactResult` y `sendCorporateContact()`.
- `lib/auth.ts`: `AuthUser`, `AuthRole`, `LoginInput`, `ChangePasswordInput`, `login()` (`POST /auth/login`), `getCurrentUser()` (`GET /auth/me`), `logout()` (`POST /auth/logout`, `204`) y `changePassword()` (`PATCH /auth/me/password`).
- `frontend/.env.example`: documenta `NEXT_PUBLIC_API_URL`; el `.env` local apunta a `http://localhost:3001` y no se commitea.
- `frontend/test/unit/**/*.spec.{ts,tsx}`: 22 archivos y 125 tests con Vitest/RTL (`ContactSection`, `FocusAreaDetail`, `FocusAreasSection`, `SiteHeader`, `LoginForm`, `AdminShell`, `AdminSidebar`, `AccountManager`, `BannersManager`, `NewsEditor`, `NewsManager`, `RichTextEditor`, `NewsCard`, `EjesEditor`, `EjesManager`, `EquipoManager`, `api`, `banners`, `contact`, `focus-areas`, `news`, `team`).
- `frontend/test/e2e/**/*.e2e-spec.ts`: 8 archivos y 17 tests con Playwright (`home`, `focus-area`, `contact`, `admin`, `banners`, `noticias-admin`, `ejes-admin`, `equipo-admin`), API mockeada en `test/fixtures/api.ts` (incluye `mockAuthApi` para login/me/password/logout y `mockBannersApi`/`mockNewsApi`/`mockFocusAreasApi`/`mockTeamMembersApi` con estado para GET/POST/PATCH/DELETE, listado paginado y PDF), mocks de `next/image` y `next/link`.
- `frontend/vitest.config.mts`: plugin React, `resolve.tsconfigPaths`, aliases de mocks para `next/image`/`next/link`, `jsdom`, `test/setup.ts` e include de unitarios.
- `frontend/playwright.config.ts`: `testDir: ./test/e2e`, `testMatch: **/*.e2e-spec.ts`, Chromium, `baseURL: http://localhost:3000` y `webServer: npm run build && npm run start`.
- `frontend/test/setup.ts`: jest-dom, cleanup, `vi.unstubAllGlobals()` y fallback de `scrollIntoView`.
- `frontend/package.json`: scripts `test`, `test:watch`, `test:e2e`, `test:all`; dependencias de test en `devDependencies`.
- No hay: detalle público de noticias, aliados, donaciones ni voluntariado; panel completo por rol (login + shell de `/admin` + gestión de banners/noticias/ejes/equipo + cuenta); gestión de aliados, usuarios y settings desde la UI; widget de WhatsApp.
- `frontend/AGENTS.md` es generado por `next dev`: no editarlo a mano.


## 5. Deuda técnica y riesgos

| # | Item | Impacto |
|---|---|---|
| 1 | RF-001, RF-002, RF-003 y RF-006 tienen backend completo con panel; RF-004 tiene backend + landing sin panel; RF-005 solo backend; RF-014 tiene backend + formulario corporativo; RF-015 solo backend; RF-008 a RF-013 no tienen UI. | El entregable todavía no es funcional para la ONG: faltan el resto del panel y varias vistas públicas. |
| 2 | Requerimientos con criterios `[x]` y estados de implementación; NFR vacíos. | Un agente puede creer que los criterios `[x]` ya están verificados. |
| 3 | Falta cerrar el estado/historial de talleres (hoy no hay columna `status`) y el modelo de donaciones. Las categorías de noticias y sponsors ya están cerradas como enums. Para equipo se asumió `1:1`, JPG/PNG/WebP y `≤5MiB` (RF-007). | Riesgo de implementar supuestos erróneos. Ver `arquitectura.md`. |
| 4 | `PORT` del backend y de Next valen `3000` por defecto. | Conflicto de puertos en desarrollo local. |
| 5 | `migrationsRun: true` + seed en `OnModuleInit` en cada arranque. | Hay que revisar el impacto al desplegar y al cambiar credenciales de seed. |
| 6 | El adaptador de Cloudinary cubre imágenes y PDF (RF-004) y el backend ya envía correo (RF-014/015). La landing solo tiene el formulario corporativo. | Falta la UI de voluntariado y el panel/settings de correos; la verificación con SMTP real depende de credenciales. |
| 7 | No hay configuración editable del sitio (teléfono/WhatsApp, CBU, alias, enlaces, emails). | La ONG no podría autogestionarse: RF-012/013 y parte de RF-009/011. |
| 8 | No hay pipeline de CI/CD, ni entorno de producción definido, ni manual/runbook. | La entrega y el soporte posterior quedan sin documentar. |
| 9 | Los tests e2e dependen de un PostgreSQL local con credenciales por defecto. | Deben ejecutarse con un `TEST_DATABASE_URL` explícito en cualquier otro entorno. |
| 10 | `getLatestNews()` pide `limit=3` y el backend ya acepta `?limit=`; los banners se siguen trayendo completos y cortando en cliente. | Ineficiencia menor solo en banners. |
| 11 | "Noticias" navega a `/noticias` y al panel `/admin/noticias`; "Administración" a `/login`; "Banners" a `/admin/banners`, "Ejes de Acción" a `/admin/ejes`, "Miembros del Equipo" a `/admin/equipo` y "Cuenta" a `/admin/cuenta`. Quedan como `href="#"` los CTA "Quiero donar"/"Sumarme"; "Configuración" sigue inerte. | Navegación pública completa salvo CTAs; panel con Banners, Noticias, Ejes, Equipo y cambio de contraseña. |
| 12 | El carrusel limita a 3 banners en el frontend (`slice(0, 3)`), pero el backend no impone ese máximo. | Si la ONG carga más de 3, los adicionales no se ven en la landing; definir si el límite es de negocio o solo visual. |
| 13 | Los tests frontend cubren la landing, el listado público de noticias, el login, el guard/shell de `/admin`, la gestión de banners/noticias/ejes/equipo y el cambio de contraseña; la E2E mockea la API y todavía no hay suite del panel completo por rol ni integración E2E contra backend real. | Huecos de cobertura en el resto de módulos de gestión (aliados, usuarios), roles y contratos reales entre frontend y backend. |

## 6. Regla de actualización

Después de implementar cualquier RF, actualizar en el mismo cambio:

1. La matriz de la sección 2 (estado real y evidencia).
2. El inventario de endpoints y/o entidades de la sección 3.
3. El inventario del frontend de la sección 4 si cambió la UI.
4. `agents/api.md` y, si corresponde, `agents/plan-de-implementacion.md`.
5. `agents/arquitectura.md` y `agents/convenciones.md` si cambió la estructura o las convenciones del frontend.
