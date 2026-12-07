# Arquitectura de Manos en Acción

> Documento de referencia para agentes. Describe la arquitectura **actual** y la **propuesta** para los módulos pendientes. Lo que está marcado como propuesto no existe todavía en el código.

## 1. Vista general

```mermaid
flowchart LR
    Visitante -->|HTTP| Web[Frontend Next.js\napp/]
    Admin[Admin / Editor] -->|HTTP| Web
    Web -->|REST + cookie de sesión| API[Backend NestJS 12]
    API -->|TypeORM| DB[(PostgreSQL)]
    API -->|keys de archivos| Storage[(Cloudinary\nimágenes y PDF)]
    API -->|preferencias de pago| MP[Mercado Pago API]
    API -->|SMTP / API de correo| Mail[Proveedor de email]
    Visitante -->|wa.me| WA[WhatsApp de la ONG]
```

- El frontend es una aplicación Next.js (App Router) y el backend una API REST NestJS.
- Los archivos binarios (imágenes y PDF) **no** se guardan en PostgreSQL: en la base se persiste solo una clave/URL. Cloudinary es el proveedor de storage definido (sección 7).
- La UI pública y el panel administrativo comparten frontend; el backend mantiene sesiones persistentes en PostgreSQL y envía una cookie HttpOnly al navegador. No hay JWT Bearer ni tokens en el cliente.

## 2. Backend

### Módulos actuales

| Módulo | Responsabilidad | Archivos clave |
|---|---|---|
| `AppModule` | Configuración global, TypeORM, autenticación, autorización, pipe de validación | `src/app.module.ts` |
| `UsersModule` | Entidad `User`, CRUD de usuarios (alta de editores), seed | `src/users/`, `src/seeds/users.seed.ts` |
| `AuthModule` | Login, logout, `/me`, cambio de contraseña, proveedor de sesión por cookie y store TypeORM | `src/auth/` |
| `ContactModule` | Formularios públicos de contacto (RF-014/RF-015): validación, mails y `502` si falla el proveedor | `src/contact/` |
| `MailModule` | `MAIL_SENDER` + adaptador de `@nestjs-modules/mailer` (SMTP o `FileTransport`) | `src/mail/` |
| `TeamMembersModule` | Equipo (RF-002): CRUD con foto en Cloudinary y baja física | `src/team/` |
| `BannersModule` | Carrusel (RF-006): posición automática, PATCH y baja física | `src/banners/` |
| `NewsModule` | Noticias (RF-001): CRUD, preview y sanitización de HTML | `src/news/` |
| `WorkshopsModule` | Ejes de acción y talleres (RF-003) con PDF adjunto (RF-004) | `src/workshops/` |
| `SponsorsModule` | Patrocinadores (RF-005): logo, categoría y link, baja física | `src/sponsors/` |
| `StorageModule` | `StorageService`, adaptador Cloudinary y reglas de imagen/PDF | `src/storage/` |
| `Authorization` | Policies `ContentPolicy` y `AdminPolicy` | `src/authorization/` |
| `Schemas` | Esquemas Zod de env/auth/users/team/banners/news/workshops/sponsors/contact y tipos derivados | `src/schemas/` |
| `Migrations` | DDL versionado de PostgreSQL | `src/migrations/` |

### Ciclo de una request

```
Request
  → StandardSchemaValidationPipe (Zod, registrado como APP_PIPE)
  → Guard de autenticación por sesión/cookie de @nestjs/authentication (salvo @Public())
  → @Can(Policy, 'acción') de @nestjs/authorization (salvo rutas públicas)
  → Controller (delgado: delega al service)
  → Service (reglas de negocio, TypeORM, errores HTTP)
  → Repository/TypeORM → PostgreSQL
  → Respuesta (DTO público, sin campos sensibles)
```

Reglas derivadas de este flujo:

- Ninguna ruta nueva queda sin `@Public()` o `@Can(...)`.
- La validación es declarativa con esquemas Zod; no se valida a mano dentro del service salvo reglas de negocio.
- Los controllers no contienen lógica de negocio; los services no lanzan respuestas HTTP directamente sino excepciones de Nest (`BadRequestException`, `UnauthorizedException`, `ForbiddenException`, `NotFoundException`, `ConflictException`, etc.).
- Los DTO de entrada salen de `z.infer` y viven en `src/schemas/*.schemas.ts`.
- Las respuestas públicas se construyen con helpers explícitos (patrón actual: `toPublicUser`), nunca con `return entity` directo si la entidad tiene campos sensibles.

### Autorización

| Política | Método | Quién puede |
|---|---|---|
| `ContentPolicy` | `manage` | `admin` y `editor` |
| `AdminPolicy` | `manageEditors` | `admin` |
| `AdminPolicy` | `manageEditor` | `admin`, sobre un `editor` distinto de sí mismo |
| `AdminPolicy` | `manageDonationCredentials` | `admin` (declarado, sin endpoint aún) |
| `AdminPolicy` | `manageContactEmails` | `admin` (declarado, sin endpoint aún) |
| `AdminPolicy` | `manageSiteSettings` | `admin` (declarado, sin endpoint aún) |

Los métodos declarados pero sin uso son el punto de extensión natural para RF-009, RF-011 y RF-012. `manageContactEmails` sigue sin endpoint: los correos de contacto se configuran hoy con `CONTACT_CORPORATE_EMAIL`/`CONTACT_VOLUNTEER_EMAIL`.

### Datos y migraciones

- Entidades reales: `User` (`users`), `AuthSession` (`auth_sessions`), `TeamMember` (`team_members`), `Banner` (`banners`), `Sponsor` (`sponsors`), `FocusArea` (`focus_areas`), `Workshop` (`workshops`) y `News` (`news`).
- `User`: UUID, email único normalizado, name, `password_hash` (`select: false`) y enum `user_role` (`editor`, `admin`).
- `News`: `title(200)`, `subtitle(300 nullable)`, `body_html` (text), `published_at`, `category` enum `news_category` (`Institucional`, `Actividades`, `Voluntariado`, `Proyectos`, `General`), `image_key` NOT NULL, `author_id` FK→`users` `ON DELETE SET NULL`, timestamps e índice `(category, published_at)`.
- `Workshop`: `title(200)`, `description(2000)`, `image_key`, `pdf_key`/`pdf_name` nullable y `focus_area_id` FK→`focus_areas` `ON DELETE RESTRICT`. `FocusArea`: `name(120)`, `description(1000 nullable)`, `image_key`.
- `Sponsor`: `name`, `category` enum `sponsor_category` (`corporate_support`, `friend_organizations`), `website_url(2048 nullable)`, `image_key`; sin columna `active` (baja física).
- Los enums de PostgreSQL se crean en la migración (`CREATE TYPE "user_role"`, `"news_category"`, `"sponsor_category"`). Los enums nuevos deben crearse de forma similar en su propia migración.
- `synchronize: false`: el esquema solo cambia por migración. Cada migración nueva se agrega al array `migrations` de `app.module.ts`; no se agrega automáticamente aunque `autoLoadEntities` cargue las entidades.
- En `NODE_ENV=test` se usa `TEST_DATABASE_URL` y `dropSchema: true`.
- El seed de usuarios corre al iniciar el módulo; es idempotente por email.

### Configuración

`envSchema` (Zod) valida al arrancar: `NODE_ENV`, `PORT`, `CORS_ORIGIN`, `SESSION_IDLE_TTL` (`1d`), `SESSION_ABSOLUTE_TTL` (`7d`), `DATABASE_URL`/`TEST_DATABASE_URL` según entorno, credenciales de seed, de Cloudinary y variables de correo. Ya no hay variables JWT. `.env.example` enumera los nombres; los valores reales viven solo en `.env` (ignoreado) o en el entorno del servidor. La cookie es `__Host-sid` en producción (`Secure`, `SameSite=Lax`) y `sid` en tests. Correo: `MAIL_TRANSPORT` (`file` o `smtp`), `MAIL_FROM`, `SMTP_URL` (si `smtp`), `CONTACT_CORPORATE_EMAIL` y `CONTACT_VOLUNTEER_EMAIL`; con `file` los mensajes se escriben en `backend/var/mail`.

**Distinción importante para los RF pendientes:** hay datos que la ONG debe poder cambiar desde el panel sin tocar código (teléfono de WhatsApp, datos bancarios, enlaces a Donar Online/Help, emails de contacto y credenciales de Mercado Pago). Esos datos no son configuración de arranque: son **datos del sitio**. Recomendación: guardarlos en una tabla `site_settings` con acceso restringido por `AdminPolicy.manageSiteSettings`; mantener secretos de pago en variables de entorno si no se implementa cifrado. Ver sección 7.

## 3. Frontend

- `app/layout.tsx`: layout raíz, `lang="es"`, metadata real ("Manos en Acción") y fuentes Geist, Geist Mono y Fraunces; solo estructura `html`/`body`, sin chrome público.
- `app/(public)/layout.tsx`: layout de las páginas públicas; monta `SiteHeader`, el contenido y `SiteFooter`. Rutas privadas fuera de `(public)` no heredan ese chrome.
- `app/(public)/page.tsx`: landing pública compuesta por `BannersSection`, `NewsSection` (`#noticias`), `FocusAreasSection` (`#ejes-de-accion`), `AboutSection` (`#quienes-somos`) y `ContactSection` (`#contacto`), con divisores punteados.
- `app/(public)/ejes/[id]/page.tsx`: detalle público de un eje; usa `Suspense` + `FocusAreaDetailSkeleton` y resuelve `params` antes de renderizar `FocusAreaDetail`.
- `app/login/page.tsx`: `/login` minimalista, sin chrome público; usa `LoginForm`.
- `app/admin/layout.tsx`: `/admin`; envuelve el contenido con `AdminShell` (guard de sesión + sidebar). `page.tsx` redirige a `/admin/banners` para evitar una vista en blanco.
- `app/admin/banners/page.tsx`: `/admin/banners`; metadata propia y renderiza `BannersManager` (admin y editor).
- `app/admin/cuenta/page.tsx`: `/admin/cuenta`; metadata propia y renderiza `AccountManager` (admin y editor) para cambiar la contraseña propia con `PATCH /auth/me/password`.
- `app/admin/noticias/page.tsx`: `/admin/noticias`; metadata propia y renderiza `NewsManager` (admin y editor) con listado paginado y editor 2x2 con previews.
- `app/admin/ejes/page.tsx`: `/admin/ejes`; metadata propia y renderiza `EjesManager` (admin y editor) con alta de ejes/talleres, edición, baja y reordenamiento.
- `app/admin/equipo/page.tsx`: `/admin/equipo`; metadata propia y renderiza `EquipoManager` (admin y editor) con alta/edición de integrantes, baja y reordenamiento.
- `app/(public)/noticias/page.tsx`: listado público paginado de noticias con búsqueda y filtro por categoría; está envuelto por `loading.tsx` y usa `NewsListItem`, `NewsFilters`, `NewsPagination` y `NewsBreadcrumb`.
- `app/globals.css`: Tailwind 4 con tokens de paleta (`--background`, `--foreground`, `--brand-blue`, `--brand-blue-dark`, `--tint`, `--muted`, `--line`, `--accent`, `--focus-areas`) y tipografías. El chrome se separa por route groups: `(public)` con header/footer y login/admin directo bajo `app/` sin chrome; no hay reglas `:has` ni marcadores de ruta.
- `next.config.ts`: `cacheComponents`, `partialPrefetching`, `experimental.agentFeedback`, loader de Tailwind para Turbopack y `images.remotePatterns` para `res.cloudinary.com`.
- Alias `@/*` → raíz de `frontend/`.
- `components/`: `SiteHeader` y `SiteFooter` (layout), `BannersSection`, `NewsSection`, `FocusAreasSection`, `FocusAreaDetail`, `FocusAreaDetailSkeleton`, `AboutSection`, `ContactSection`, `news/` (piezas de noticias reutilizables: `NewsCard`, `NewsListItem`, `NewsFilters`, `NewsPagination`, `NewsBreadcrumb`), `auth/LoginForm`, `admin/AdminShell` + `admin/AdminSidebar` (navegación, Banners/Noticias/Ejes de Acción/Miembros del Equipo/Cuenta como links, Configuración inerte visible solo para admin, y logout), `admin/BannersManager`, `admin/NewsManager` + `admin/NewsEditor` + `admin/RichTextEditor`, `admin/EjesManager` + `admin/EjesEditor`, `admin/EquipoManager` y `admin/AccountManager`. Los componentes de sección se nombran `<Nombre>Section.tsx`; los de layout, por su rol (`SiteHeader`); los privados se agrupan en `auth/` y `admin/`.
- `lib/`: `api.ts` (helper `api<T>()` y `ApiError`), `auth.ts` (`AuthUser`, `login()`, `getCurrentUser()`, `logout()`, `changePassword()`), `banners.ts`, `news.ts` (paginado + CRUD + `newsExcerpt`), `focus-areas.ts` (ejes y talleres con `position` + CRUD + PDF), `team.ts` (equipo con `position` + CRUD, sin `bio` en el input) y `contact.ts` (tipos y funciones por dominio). La URL base sale de `NEXT_PUBLIC_API_URL` (default `http://localhost:3000`; en local se usa `http://localhost:3001`).
- El cliente `api()` envía `credentials: "include"` y serializa JSON cuando el body no es `FormData`; `ApiError` conserva el status para distinguir `404`.
- Los componentes con datos son client components (`"use client"`) porque hacen fetch en `useEffect`; el resto puede ser server component.
- Las imágenes de Cloudinary se renderizan con `next/image` y el host está permitido en `next.config.ts`.
- La navbar usa anclas reales para "Ejes de acción", "¿Quiénes somos?" y "Contacto", y rutas reales para "Noticias" (`/noticias`) y "Administración" (`/login`). Quedan placeholders (`href="#"`) para "Quiero donar" y "Sumarme".
- Tests: unitarios con Vitest + Testing Library/jsdom en `test/unit/**/*.spec.{ts,tsx}`; E2E con Playwright/Chromium en `test/e2e/**/*.e2e-spec.ts`. La E2E mockea la API con `test/fixtures/api.ts` y no requiere backend.

Estructura actual y pendientes:

```
frontend/
├── app/
│   ├── layout.tsx        layout raíz: html/body, fuentes y metadata
│   ├── (public)/
│   │   ├── layout.tsx    header y footer de páginas públicas
│   │   ├── page.tsx      landing completa
│   │   ├── ejes/[id]/    detalle de eje de acción
│   │   └── noticias/     listado público de noticias
│   ├── login/            /login minimalista, sin chrome público
│   └── admin/            /admin con guard de sesión y sidebar; /admin/banners, /admin/noticias, /admin/ejes, /admin/equipo y /admin/cuenta; módulos pendientes
├── components/           secciones públicas, news/, SiteHeader/SiteFooter, auth/LoginForm, admin/{AdminShell,AdminSidebar,BannersManager,NewsManager,NewsEditor,RichTextEditor,EjesManager,EjesEditor,EquipoManager,AccountManager}
├── lib/                  api, auth, banners, news, focus-areas, team, contact
└── test/                 unit (Vitest/RTL), e2e (Playwright), fixtures y mocks
```

Antes de crear rutas o usar APIs de Next, leer `frontend/node_modules/next/dist/docs/`. `frontend/AGENTS.md` es autogenerado y no se edita manualmente.

## 4. Modelo de datos

### Actual (implementado)

```mermaid
erDiagram
    USERS {
        uuid id PK
        varchar email UK
        varchar name
        varchar password_hash
        user_role role
    }
    AUTH_SESSIONS {
        uuid id PK
        uuid user_id FK
        timestamp expires_at
        timestamp last_active_at
    }
    USERS ||--o{ NEWS : escribe
    USERS ||--o{ AUTH_SESSIONS : abre
    FOCUS_AREAS ||--o{ WORKSHOPS : agrupa
    NEWS {
        uuid id PK
        varchar title
        varchar subtitle
        text body_html
        timestamp published_at
        news_category category
        varchar image_key
        uuid author_id FK
    }
    FOCUS_AREAS {
        uuid id PK
        varchar name
        varchar description
        varchar image_key
    }
    WORKSHOPS {
        uuid id PK
        varchar title
        varchar description
        varchar image_key
        varchar pdf_key
        varchar pdf_name
        uuid focus_area_id FK
    }
    TEAM_MEMBERS {
        uuid id PK
        varchar name
        varchar role
        varchar bio
        varchar image_key
    }
    BANNERS {
        uuid id PK
        int position
        varchar image_key
    }
    SPONSORS {
        uuid id PK
        varchar name
        sponsor_category category
        varchar website_url
        varchar image_key
    }
```

### Propuesto (según `diagramaDeEntidades.puml` y los RF)

```mermaid
erDiagram
    SITE_SETTINGS ||--o{ DONATIONS : configura
```

Tablas/entidades a crear, con campos mínimos derivados de los RF (nombres definitivos se ajustan al implementar):

| Entidad | Campos previstos | RF |
|---|---|---|
| `site_settings` | claves/valores: email de contacto, WhatsApp, CBU/CVU, alias, banco, titular, CUIT, URLs de Donar Online/Help, credenciales MP | RF-009, RF-011…RF-013 |
| `donations` | monto, moneda, estado, `preference_id`, email del donante, fecha | RF-008, RF-011 |
| `contact_messages` | tipo (empresarial/voluntario), email, asunto, cuerpo, estado de envío. **No implementada**: RF-014/RF-015 envían el correo sin persistir el mensaje. | RF-014, RF-015 |

Ya implementados: `users`, `auth_sessions`, `team_members`, `banners`, `sponsors`, `focus_areas`, `workshops`, `news`. Los PDF de talleres se guardan en `workshops.pdf_key` (no hay tabla `attachments` separada).

Los archivos/keys siguen el modelo del diagrama: `STORED_FILES` con `key` (equivalente al `public_id` de Cloudinary) y cada entidad guarda la clave, no el binario. La URL se obtiene con `getUrl`.

## 5. Almacenamiento de archivos

- Cloudinary es el proveedor elegido para imágenes y PDF. Ya está instalado el SDK `cloudinary` (`^2.11.0`) y `@types/multer` (`^2.3.0`, agregado a `compilerOptions.types`).
- Implementación real: `StorageService` valida MIME por contenido, tamaño y ausencia de archivo; `StorageAdapter` (token `STORAGE_ADAPTER`) encapsula el SDK. `CloudinaryStorageAdapter` sube por data URI base64, guarda el `public_id` como `key` y construye la URL segura con `getUrl`. `uploadImage(file, rule)` → `{ key, url }`; `delete(key)`; `getUrl(key, rule)`.
- `delete(key)` usa `destroy` con `invalidate: true` y trata `not found` como éxito. `StorageService.delete()` es best-effort para limpiezas de rollback; `deleteRequired()` reintenta 3 veces y traduce el fallo a `502` para borrados visibles para el usuario.
- Las entidades guardan solo la clave (`image_key`, `pdf_key`), nunca el binario ni credenciales. La URL se deriva al responder.
- RF-002 usa baja física sincrónica, sin columna `active` ni job/outbox: `DELETE /team-members/:id` purga Cloudinary y luego elimina la fila. Si falla la purga no se toca PostgreSQL; si falla PostgreSQL después de la purga, queda una fila con imagen rota hasta reintentar el `DELETE`.
- Los PDF se suben como recurso `raw` de Cloudinary con `uploadPdf(file, PDF_RULE)` y se guardan en `workshops.pdf_key`/`pdf_name`. `DELETE /workshops/:id/pdf` los desvincula; borrar el taller purga imagen y PDF antes de la fila (RF-004).
- Reglas (RF-007):
  - `TEAM_IMAGE_RULE`: JPG/PNG/WebP, `≤5MiB`, carpeta `team-members`, `1000x1000` con `crop: fill` y `gravity: face` (retrato `1:1`, supuesto documentado).
  - `SPONSOR_IMAGE_RULE`: carpeta `sponsors`, `1000x1000` con `crop: limit`, sin `gravity`.
  - `BANNER_IMAGE_RULE`: carpeta `banners`, sin transformación de dimensiones ni recorte; se mantienen `quality: auto` y `fetch_format: auto`. `1920x1080` (`16:9`) es solo una recomendación visual.
  - `NEWS_IMAGE_RULE`: carpeta `news`, `1200x630` (16:9) con `crop: limit`, sin `gravity`.
  - `WORKSHOP_IMAGE_RULE` y `FOCUS_AREA_IMAGE_RULE`: carpetas `workshops` y `focus-areas`, `1000x1000` con `crop: limit`, sin `gravity`.
  - `PDF_RULE`: `application/pdf`, `≤10MiB`, carpeta `workshops/pdfs`, recurso `raw`.
  - Los formularios deben mostrar las dimensiones y formatos usando la misma tabla de reglas que el servidor.
- Las credenciales de Cloudinary (`CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `CLOUDINARY_FOLDER`) se leen de variables de entorno; nunca se escriben en la BD, logs ni documentación. En tests `NODE_ENV=test` son opcionales y el adaptador se mockea. Hoy `CLOUDINARY_FOLDER` se valida pero no se usa: la carpeta efectiva de equipo es `team-members` (`TEAM_IMAGE_RULE.folder`).

## 6. Integraciones externas

| Integración | RF | Estado | Notas de arquitectura |
|---|---|---|---|
| Mercado Pago Checkout API | RF-011 | No implementado | El backend crea la preferencia con credenciales vigentes y devuelve `init_point`. URLs `success`/`failure`/`pending` deben apuntar al frontend. Errores de credenciales/comunicación → `502`. |
| Transferencia / Donar Online / Help | RF-012 | No implementado | Datos editables desde `site_settings`; enlaces con `target="_blank"` y `rel="noopener noreferrer"`. |
| WhatsApp `wa.me` | RF-013 | No implementado | Número con código de país desde `site_settings`; widget solo en vistas públicas. |
| SMTP / API de correo | RF-014, RF-015 | **Backend implementado; UI corporativa en landing** | `POST /api/contact/corporate` y `/api/contact/volunteer` con `Reply-To` del remitente; asunto fijo "Postulante a Voluntariado" para RF-015. Fallo del proveedor → `502`. En desarrollo, `MAIL_TRANSPORT=file` escribe en `backend/var/mail`. |

## 7. Decisiones tomadas y decisiones abiertas

### Tomadas (no volver a discutir salvo que el equipo lo pida)

- NestJS 12 + ESM con imports `.js`; Zod + `StandardSchemaValidationPipe`; TypeORM con migraciones; sesiones persistentes con cookie HttpOnly y CSRF por origen; policies de Nest; Swagger decorado en español; Vitest para tests.
- React/Next en el frontend; Tailwind 4 con Turbopack.
- Cloudinary como proveedor de storage de archivos; los binarios quedan fuera de PostgreSQL y en BD se guarda solo la clave/URL.
- Para equipo, la foto se envía en el mismo `multipart/form-data` del CRUD (`image`); no hay endpoint separado de subida. Supuesto documentado: retrato `1:1`, JPG/PNG/WebP, `≤5MiB`.
- Para banners no hay columna `active`: se descartó la activación/desactivación y `DELETE` es una baja física que purga Cloudinary con `deleteRequired` y luego elimina la fila (mismo patrón que equipo y sponsors). La posición se asigna automáticamente como `max(position) + 1` y se reordena con `PATCH`; no hay endpoint de reorden en lote. Después de un `DELETE` se decrementa en 1 la posición de los banners posteriores al eliminado (sin renumeración global), para que el próximo alta reutilice ese hueco.
- Banners: las imágenes se sirven con sus dimensiones/proporción originales; el backend no aplica `crop: fill` ni `gravity`. `1920x1080` (`16:9`) sigue siendo solo una recomendación para la carga; el frontend usa un contenedor `16:9` con `objectFit: "cover"` (RF-006/RF-007).
- Noticias: las categorías son un enum fijo de PostgreSQL (`news_category`): `Institucional`, `Actividades`, `Voluntariado`, `Proyectos`, `General`; no hay tabla `categories` editable. `publishedAt` lo genera el servidor (no se acepta del cliente) y no cambia al editar. El HTML se sanitiza con `sanitize-html` (allowlist) y la imagen es `1200x630`. `GET /news` es paginado (`page`/`limit` máx. 20) con `category` y `search`; el detalle devuelve `bodyHtml` y el listado `excerpt` de hasta 200 caracteres.
- Ejes y talleres: el eje es obligatorio (`focus_area_id` FK con `ON DELETE RESTRICT`); no se puede borrar un eje con talleres (`409`). El PDF es opcional y se guarda embebido en el taller (`pdf_key`/`pdf_name`), sin tabla `attachments`.
- Sponsors: categorías cerradas (`corporate_support`, `friend_organizations`); sin columna `active` (baja física con purga de la imagen).
- Roles: solo `admin` y `editor`. El alta pública de usuarios no existe.
- Landing pública: secciones `BannersSection`, `NewsSection`, `FocusAreasSection`, `AboutSection` y `ContactSection`; listado público en `/noticias`, detalle de eje en `/ejes/[id]`; header/footer en `app/(public)/layout.tsx`. Las anclas "Ejes de acción", "¿Quiénes somos?" y "Contacto" ya navegan; "Noticias" y "Administración" navegan a `/noticias` y `/login`; "Quiero donar" y "Sumarme" siguen como placeholders (`href="#"`).
- Carrusel: muestra como máximo 3 banners (`slice(0, 3)`) aunque el backend pueda tener más; rotación automática cada 6 s, pausa al hover y navegación manual con dots/flechas. La imagen principal ocupa todo el ancho con relación `16:9` (`1920x1080`); no hay miniaturas.
- Panel de banners: `/admin/banners` valida la sesión con el layout de `/admin`, sube una imagen por vez (`FormData`), muestra recordatorio `1920x1080`/`16:9` y reordena localmente con drag & drop HTML5 o flechas accesibles; el orden se persiste recién con “Guardar orden” mediante `PATCH /banners/:id` secuenciales. La baja usa confirmación inline y recarga el listado para reflejar la compactación de posiciones.
- Panel de noticias: `/admin/noticias` lista con `GET /news?page=&limit=20`; el editor 2x2 muestra imagen, contenido y dos previews en vivo (landing con `NewsCard` y `/noticias` con `NewsListItem compact`). Al crear exige imagen; al editar la conserva si no se reemplaza. Las previews usan `newsExcerpt` y no inyectan HTML. `RichTextEditor` usa `contentEditable` + `document.execCommand` (negrita, cursiva, `h3`, párrafo y listas).
- Panel de ejes y talleres: `/admin/ejes` carga `GET /focus-areas` (ejes con talleres y `position`) y edita en memoria. La sección superior alterna con dos botones entre alta de eje y de taller compartiendo la carga de imagen; el taller elige eje, admite `pdfName`/PDF opcional y descripción de texto plano (no usa `RichTextEditor` porque el backend guarda `varchar`, no HTML). Los ejes se muestran en una grilla de hasta 4 por fila (igual que la landing) y se reordenan con flechas ←/→; los talleres, dentro de cada eje, con flechas ↑/↓. “Guardar orden” envía `PATCH` de `position` secuenciales (1..n por nivel). También permite editar/eliminar con confirmación inline. Borrar un eje con talleres devuelve `409` y se muestra como error. Terminología de UI: en este panel la etiqueta «programa» equivale al «taller» del modelo (`Workshop`); la landing y la API conservan «talleres»/`workshops`.
- Panel de equipo: `/admin/equipo` sigue el patrón de banners (estilo de selección). Arriba el alta/edición de integrante (nombre, rol y foto; **la bio no se edita** desde el frontend porque su columna se quitará del backend) y abajo una fila horizontal scrolleable de tarjetas selectables con drag & drop HTML5 + flechas ←/→ y “Guardar orden” (`PATCH` de `position` secuenciales), más “Editar seleccionado” y “Eliminar seleccionado” con confirmación inline. La tarjeta muestra imagen, nombre, rol y posición.
- Noticias en la landing: últimas 3 vía `GET /news?limit=3`; la tarjeta (`NewsCard`) muestra subtítulo completo si existe; si no, el `excerpt` del backend limitado a 2 líneas con `line-clamp-2`.
- Ejes de acción: grilla 1/2/4 columnas; el detalle muestra descripción, talleres y PDF opcional. Los talleres se enlazan con hash `#taller-<id>` y se hace scroll al terminar la carga.
- Equipo: ≤4 integrantes en grilla; >4 en carrusel con autoplay de 6 s, pausa en hover/focus y cantidad visible según breakpoint (1/2/3/4).
- Contacto: formulario corporativo con `email`, `title` y `message`; `POST /api/contact/corporate`; validación/trim en cliente, confirmación, limpieza y estados `role="alert"`/`role="status"`.
- Consumo de API desde el frontend: `NEXT_PUBLIC_API_URL` y `credentials: "include"`; `/news` acepta paginación y `?limit=` (máx. 20), mientras `/banners` sigue trayéndose completo y cortándose en cliente. `ApiError` conserva el status HTTP.
- Testing frontend: Vitest + Testing Library/jsdom para unitarios y Playwright/Chromium para E2E. Los E2E mockean la API con `test/fixtures/api.ts`; no requieren backend. Se mockean `next/image` y `next/link` en Vitest.
- Naming del frontend: `components/<Nombre>Section.tsx` para secciones de página, componentes de detalle por su rol (`FocusAreaDetail`) y `lib/<dominio>.ts` para acceso a API y tipos.

### Abiertas (preguntar antes de asumir)

| Tema | Por qué importa | Recomendación provisoria |
|---|---|---|
| Estado de talleres | RF-003 pide conservar historial, pero la implementación actual de `workshops` no tiene columna `status` y `DELETE` borra la fila. | Definir con la ONG si se agrega `status` + baja lógica antes de la UI de talleres. |
| Categorías de noticias a futuro | Hoy es un enum fijo; RF-001 hablaba de catálogo/tag editable. | Mantener el enum cerrado para la entrega; si la ONG pide más, migrar a tabla `categories`. |
| Modelo de `Donation` | El diagrama dice "definir todos juntos más tarde". | Registrar al menos monto, estado y `preference_id`; no guardar datos de tarjeta. |
| Credenciales de Mercado Pago | RF-009 dice que el admin debe poder actualizarlas; RF-011 las usa. | Datos no sensibles en `site_settings`; secretos en variables de entorno de la plataforma de deploy, salvo que se implemente cifrado en BD. |
| Datos bancarios y URLs | RF-012 exige edición sin tocar código. | `site_settings`, validados con Zod y con copia al portapapeles en el frontend. |
| Correos de contacto configurables | Hoy `CONTACT_CORPORATE_EMAIL`/`CONTACT_VOLUNTEER_EMAIL` vienen de variables de entorno y `manageContactEmails` no tiene endpoint. | Mantener variables por ahora; si RF-009 exige edición desde panel, crear `site_settings` y usar `manageContactEmails`. |
| Entorno de despliegue | No hay definido hosting ni dominio. | Definir antes de cerrar F5; el runbook de operación depende de esto. |

## 8. Convenio de nombres para lo nuevo

- Tablas en `snake_case` plural (`team_members`, `focus_areas`).
- Entidades TypeScript en `PascalCase` singular (`TeamMember`, `FocusArea`) en `src/<modulo>/entities/`.
- Esquemas Zod en `src/schemas/<modulo>.schemas.ts` con sufijo `Schema` y tipos `Dto`.
- Mappers de respuesta pública en `src/<modulo>/<modulo>.mapper.ts` (`toPublicNews`, `toPublicWorkshop`).
- Decoradores de Swagger en `src/<modulo>/decorators/<modulo>-swagger.decorator.ts`.
- Ejes de acción comparten módulo con talleres: `src/workshops/` aloja `FocusAreasController`/`Service` y `WorkshopsController`/`Service`.
- Migraciones con timestamp `YYYYMMDDHHmmss-Nombre.ts`, exportando `Nombre<timestamp>` e implementando `MigrationInterface`.
- Rutas REST en plural y kebab-case cuando haga falta: `/news`, `/team-members`, `/workshops`, `/focus-areas`, `/sponsors`, `/banners`, `/site-settings`, `/donations`, `/contact`.
- Componentes de sección en `components/<Nombre>Section.tsx` (`BannersSection`, `NewsSection`, `FocusAreasSection`, `AboutSection`, `ContactSection`); componentes de layout por su rol (`SiteHeader`, `SiteFooter`) y detalles por su entidad (`FocusAreaDetail`).
- Clientes y tipos de API por dominio en `lib/<dominio>.ts` (`api.ts`, `banners.ts`, `news.ts`, `focus-areas.ts`, `team.ts`, `contact.ts`), con interfaces `Public<Entity>`.
- Tests frontend en `test/unit/**/*.spec.{ts,tsx}` para Vitest/RTL y `test/e2e/**/*.e2e-spec.ts` para Playwright; fixtures y mocks en `test/fixtures/` y `test/mocks/`.
- Variables expuestas al navegador con prefijo `NEXT_PUBLIC_` (`NEXT_PUBLIC_API_URL`).
