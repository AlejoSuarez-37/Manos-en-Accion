# AGENTS.md — Manos en Acción

Punto de entrada para cualquier agente de código que trabaje en este repositorio. Contiene las reglas del **proyecto**; las reglas específicas de los frameworks viven en los `AGENTS.md` de cada aplicación y se respetan además de estas.

## 1. Precedencia de instrucciones

| Archivo | Alcance | Regla |
|---|---|---|
| `agents/AGENTS.md` (este archivo) | Todo el repositorio | Se aplica siempre. |
| `backend/AGENTS.md` | Solo `backend/` | Instrucciones de NestJS. **No editar**: proviene del framework. |
| `frontend/AGENTS.md` | Solo `frontend/` | Instrucciones de Next.js. **No editar**: `next dev` lo regenera. |

Si dos reglas chocan, gana la más específica del directorio, salvo que este archivo diga explícitamente lo contrario (por ejemplo: "nunca subir secretos" es absoluta).

## 2. Orden de lectura obligatorio antes de escribir código

1. `agents/estado-actual.md` — qué existe de verdad y qué no.
2. `agents/arquitectura.md` — dónde va cada cosa y por qué.
3. `agents/convenciones.md` — cómo se escribe el código aquí.
4. `agents/api.md` — contrato de endpoints reales y propuestos.
5. `agents/plan-de-implementacion.md` — qué toca hacer y en qué orden.
6. `agents/requerimientos.md` — criterios de aceptación y estado de implementación (RF-001…RF-015).
7. Si vas a tocar backend: `backend/AGENTS.md` y, si aplica, la documentación oficial indicada allí.
8. Si vas a tocar frontend: `frontend/AGENTS.md` **y la guía correspondiente en** `frontend/node_modules/next/dist/docs/` (`01-app`, `02-pages`, `03-architecture`, `index.md`) antes de usar cualquier API de Next.js. Esta versión de Next tiene cambios que rompen lo que probablemente conoces.

## 3. Mapa del repositorio

```
/
├── backend/          API NestJS 12 + TypeORM/PostgreSQL + Zod (ESM)
│   ├── src/
│   │   ├── auth/           login, logout, /me, cambio de clave (sesiones)
│   │   ├── authorization/  ContentPolicy, AdminPolicy
│   │   ├── banners/        carrusel: entidad, service, controller, swagger
│   │   ├── contact/        formularios públicos de contacto (RF-014/RF-015)
│   │   ├── mail/           MAIL_SENDER + adaptador de @nestjs-modules/mailer
│   │   ├── news/           noticias: entidad, sanitización, mapper, CRUD y preview
│   │   ├── sponsors/       patrocinadores: entidad, service, controller, swagger
│   │   ├── storage/        StorageService + adaptador Cloudinary y reglas de imagen/PDF
│   │   ├── team/           equipo (RF-002): entidad, service, controller, swagger
│   │   ├── workshops/      ejes de acción y talleres; PDF adjunto (RF-003/RF-004)
│   │   ├── migrations/     migraciones SQL de TypeORM
│   │   ├── schemas/        esquemas Zod y tipos DTO derivados
│   │   ├── seeds/          seed idempotente de usuarios
│   │   └── users/          entidad, service, controller, swagger
│   └── test/               pruebas e2e con Supertest
├── frontend/         Next 16 + React 19 + Tailwind 4 (landing y listado público; panel con banners, noticias, ejes y equipo)
│   ├── app/                layout, landing, listado /noticias, detalle /ejes/[id], login, /admin y /admin/{banners,noticias,ejes,equipo,cuenta}
│   ├── components/         SiteHeader, SiteFooter, secciones públicas, news/, auth/LoginForm y admin/{AdminShell,AdminSidebar,BannersManager,NewsManager,NewsEditor,RichTextEditor,EjesManager,EjesEditor,EquipoManager,AccountManager}
│   ├── lib/                api, auth, banners, news, focus-areas, team y contact
│   └── test/               unitarias (Vitest/RTL) y e2e (Playwright)
├── agents/           documentación mantenida para agentes
└── documentacion/    material original (requerimientos.md deprecado y diagramaDeEntidades.puml)
```

Rama de trabajo habitual: `develop`. Remoto: GitHub `AlejoSuarez-37/Manos-en-Accion`.

**Terminología de UI:** en el panel `/admin/ejes` la etiqueta visible «programa» equivale al «taller» del modelo (`Workshop`); la landing y la API siguen usando «talleres»/`workshops`. No es un cambio de modelo ni de contrato.

## 4. Stack y versiones exactas

| Parte | Tecnología | Versión declarada |
|---|---|---|
| Backend | NestJS (`@nestjs/common`, `@nestjs/core`) | `^12.0.1` |
| Backend | TypeORM / `@nestjs/typeorm` / `pg` | `^1.1.3` / `^12.0.3` / `^8.23.1` |
| Backend | Validación | Zod `^4.6.7` con `StandardSchemaValidationPipe` |
| Backend | Sanitización HTML | `sanitize-html` `^2.18.2` para el cuerpo de noticias |
| Backend | Auth / autorización | `@nestjs/authentication` `^0.1.7`, `@nestjs/authorization` `^0.1.4` |
| Backend | Documentación | `@nestjs/swagger` `^12.1.2` en `/docs` |
| Backend | Pruebas / lint / build | Vitest `^4.1.2`, oxlint `^1.58.0`, TypeScript `^6.0.2` |
| Frontend | Next.js / React | `16.4.6` / `19.3.0` |
| Frontend | Tailwind / Turbopack | `4.3.3` / `@tailwindcss/turbopack` `4.3.3` |
| Frontend | Pruebas | Vitest `^5.1.2` + Testing Library/jsdom; Playwright `^1.65.2` |
| Frontend | Lint / tipos | ESLint `^9`, TypeScript `^5`, `@types/node` `^22.20.7` |

No hay campo `engines` declarado. El backend usa tipos de Node `^24` y el frontend `^22.20.7`; el entorno verificado corre Node `v22.18.0` con npm `11.12.1`. Documentá el runtime si usás otra versión.

La autenticación es por sesiones persistentes en servidor con cookie HttpOnly; no se usan tokens JWT ni de refresh.

## 5. Comandos

```bash
# Backend (desde backend/)
npm ci
cp .env.example .env      # completar valores reales; NUNCA commitear .env
npm run start:dev         # API; Swagger en http://localhost:<PORT>/docs
npm run build
npm run lint
npm test                  # unitarias (Vitest)
npm run test:e2e          # requiere PostgreSQL de test y TEST_DATABASE_URL

# Frontend (desde frontend/)
npm ci
npm run dev               # http://localhost:3000
npm run build
npm run lint
npm test                  # unitarias (Vitest + Testing Library)
npm run test:e2e          # e2e (Playwright; mockea la API y levanta build+start)
npm run test:all          # unitarias + e2e
```

`PORT` del backend por defecto es `3000` según `envSchema`, igual que Next.js. En desarrollo local conviene poner `PORT=3001` y `CORS_ORIGIN=http://localhost:3000` para evitar el conflicto. Ver `agents/api.md`. Los tests e2e del frontend no necesitan backend: `frontend/test/fixtures/api.ts` intercepta y mockea las requests.

## 6. Reglas no negociables

1. **Idioma:** toda documentación, mensaje de usuario, descripción de Swagger y texto de interfaz en español. Los identificadores de código siguen en inglés, como en el código existente.
2. **ESM estricto:** los imports relativos terminan en `.js` (aunque el archivo sea `.ts`). No usar `__dirname`; usar `import.meta.dirname`. Las pruebas usan `vi.fn()`, no `jest.fn()`.
3. **Validación:** todo cuerpo y parámetro de entrada se valida con un esquema Zod y se pasa como `@Body({ schema })` / `@Param('id', { schema })`. No introducir `class-validator` salvo decisión explícita. Los tipos DTO se derivan con `z.infer`.
4. **Autorización:** toda ruta nueva es pública con `@Public()` **o** explícitamente protegida con `@Can(Policy, 'accion')`. Ninguna ruta queda sin clasificar. `@Can.Anyone()` = cualquier usuario autenticado.
5. **Datos sensibles:** nunca devolver `passwordHash` ni secretos en respuestas; `passwordHash` es columna `select: false` y se carga solo con `addSelect` en `auth.service.ts`. Nunca escribir valores de `.env` en archivos, logs ni documentación.
6. **Persistencia:** `synchronize: false`. Todo cambio de esquema va en una migración nueva con `up`/`down` y se registra manualmente en el array `migrations` de `src/app.module.ts`.
7. **Dependencias:** antes de agregar una librería, revisar si Nest ya tiene paquete de primera parte para esa función (ver `backend/AGENTS.md`: email, storage, rate limiting, webhooks, etc.).
8. **Frontend:** leer la documentación de Next instalada antes de escribir código de Next; no asumir APIs de versiones anteriores.
9. **Alcance:** no implementar de una vez los 15 RF. Seguir `agents/plan-de-implementacion.md` y terminar una fase antes de pasar a la siguiente.
10. **No confiar en los `[x]` de `agents/requerimientos.md`:** indican criterios redactados, no funcionalidad existente. La fuente de verdad del estado es `agents/estado-actual.md`.

## 7. Cómo abordar un requerimiento

1. Ubicar el RF en `estado-actual.md` y confirmar dependencias en `plan-de-implementacion.md`.
2. Si hay una decisión de producto sin cerrar (categorías, estados de taller, datos bancarios, credenciales), buscarla en `arquitectura.md` ("Decisiones abiertas"). **Preguntar antes de inventar**; si se decide por defecto, documentar el supuesto.
3. Crear/actualizar: entidad → esquema Zod → servicio → controller con policies → decorador Swagger → tests unitarios → test e2e → migración si hay tabla nueva.
4. Verificar backend con `npm run lint`, `npm test`, `npm run test:e2e` (si hay cambios de API o BD) y `npm run build`. Verificar frontend con `npm run lint`, `npm test`, `npm run test:e2e` y `npm run build`.
5. Actualizar `estado-actual.md` y `api.md` en el mismo cambio. Un RF no termina hasta que esos dos archivos reflejen lo nuevo; si cambió UI o tests, actualizar también `arquitectura.md`, `convenciones.md` y `plan-de-implementacion.md`.

## 8. Fuera de alcance de esta documentación

No existen aún el manual de usuario para la ONG ni el runbook de despliegue/operación. Son necesarios para que la organización se autogestione sin desarrolladores, pero se escribirán en una fase posterior. No dar por existente ninguno de los dos.
