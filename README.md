# Manos en Acción

## Propósito del proyecto

Página web institucional y autogestionable para la asociación **Manos en Acción**, que asiste a personas en situación de vulnerabilidad social brindando comida, capacitaciones y trabajo.

El sitio busca convertirse en la carta de presentación formal de la ONG: mostrar con claridad sus actividades y logros, superar la obsolescencia y las barreras de administración del sitio anterior (panel de control restringido) y, a través de su alcance, generar vínculos con marcas y organismos que contribuyan mediante donaciones al desarrollo y la evolución de la asociación.

## Características principales

- **Sitio público**: landing con carrusel de banners, noticias, ejes de acción y talleres (con PDF descargable), información institucional (“Quiénes somos”, misión y visión), equipo, aliados/patrocinadores, formulario de contacto, página "Cómo sumar tus manos", donaciones (Mercado Pago, transferencia, Donar Online y Help), logo y redes sociales configurables, y widget de WhatsApp.
- **Panel de administración** (`/admin`): gestión de banners, logo del sitio, redes sociales, noticias, ejes/talleres, “Quiénes somos”, equipo, marcas y configuración del sitio (correos, WhatsApp, Mercado Pago, datos de transferencia y editores), diferenciando roles **admin** y **editor**.
- **API REST**: NestJS + TypeORM + PostgreSQL, autenticación por sesiones con cookie HttpOnly, validación con Zod, almacenamiento de imágenes/PDF en Cloudinary, envío de correo y Mercado Pago.

## Stack

| Parte | Tecnología |
|---|---|
| Backend | NestJS 12, TypeORM, PostgreSQL, Zod, Cloudinary, Mercado Pago, nodemailer |
| Frontend | Next.js 16 (App Router), React 19, Tailwind CSS 4 |
| Pruebas | Vitest + Testing Library (unitarias), Playwright (E2E frontend), Supertest (E2E backend) |

Entorno verificado: Node `v22.18.0` y npm `11.12.1`.

## Estructura del repositorio

```
/
├── backend/          API NestJS + TypeORM/PostgreSQL
├── frontend/         Aplicación Next.js (sitio público + panel admin)
├── agents/           Documentación técnica mantenida para el desarrollo
└── documentacion/    Material original del proyecto
```

## Requisitos previos

- Node.js 22+ y npm.
- PostgreSQL en ejecución (base de datos para desarrollo y, opcionalmente, una base separada para tests E2E).
- Credenciales de Cloudinary (cloud name, API key y secret).
- Opcional: cuenta/token de Mercado Pago, servidor SMTP.

## Puesta en marcha

### 1. Backend

```bash
cd backend
npm ci
cp .env.example .env
```

Completar `backend/.env` con los valores reales (nunca commitear este archivo):

- **Servidor**: `NODE_ENV=development`, `PORT=3001`, `CORS_ORIGIN=http://localhost:3000`.
  - El puerto por defecto del backend es `3000`, igual que Next.js; en local se recomienda `PORT=3001`.
- **Base de datos**: `DATABASE_URL=postgresql://usuario:clave@localhost:5432/manos_en_accion`. Para E2E: `TEST_DATABASE_URL`.
- **Seed del administrador**: `SEED_ADMIN_EMAIL` y `SEED_ADMIN_PASSWORD` (mínimo 12 caracteres). Opcionalmente `SEED_EDITOR_EMAIL` y `SEED_EDITOR_PASSWORD`.
- **Cloudinary**: `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` y `CLOUDINARY_FOLDER` (por defecto `manos-en-accion`).
- **Correo**: `MAIL_TRANSPORT=file` en desarrollo (escribe los mails en `backend/var/mail`) o `smtp` con `SMTP_URL`, además de `MAIL_FROM` y los destinatarios de respaldo `CONTACT_CORPORATE_EMAIL`, `CONTACT_VOLUNTEER_EMAIL`, `CONTACT_DONATION_EMAIL`.
- **Donaciones**: `PUBLIC_SITE_URL=http://localhost:3001` (URL base para los retornos de Mercado Pago) y `SETTINGS_ENCRYPTION_KEY` (clave base64 de 32 bytes; por ejemplo generarla con `openssl rand -base64 32`).
- **Mercado Pago (opcional)**: `MERCADOPAGO_ACCESS_TOKEN`, o cargarlo desde el panel en `/admin/configuracion`.

Luego levantar la API:

```bash
npm run start:dev
```

Al iniciar se ejecutan automáticamente las migraciones y los seeds idempotentes (usuario admin, ejes/talleres, información institucional y redes sociales iniciales). La API queda en `http://localhost:3001` y la documentación Swagger en `http://localhost:3001/docs`.

### 2. Frontend

En otra terminal:

```bash
cd frontend
npm ci
cp .env.example .env
```

Completar `frontend/.env`:

- `NEXT_PUBLIC_API_URL=http://localhost:3001`
- `NEXT_PUBLIC_WHATSAPP_PHONE` (opcional): número de respaldo si la API no devuelve uno configurado.

Levantar el sitio:

```bash
npm run dev
```

La aplicación queda disponible en `http://localhost:3000`. El panel de administración se accede directamente en `http://localhost:3000/login` (no está enlazado en la navegación pública por seguridad).

## Comandos útiles

### Backend (desde `backend/`)

```bash
npm run start:dev     # API en modo desarrollo
npm run build         # compilar
npm run start:prod    # ejecutar build
npm run lint          # lint con oxlint
npm test              # pruebas unitarias (Vitest)
npm run test:e2e      # E2E (requiere PostgreSQL y TEST_DATABASE_URL)
```

### Frontend (desde `frontend/`)

```bash
npm run dev           # servidor de desarrollo
npm run build         # build de producción
npm run start         # servir build
npm run lint          # ESLint
npm test              # pruebas unitarias (Vitest + Testing Library)
npm run test:e2e      # E2E (Playwright; mockea la API, no requiere backend)
npm run test:all      # unitarias + E2E
```
