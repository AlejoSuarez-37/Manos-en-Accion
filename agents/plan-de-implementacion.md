# Plan de implementación

Orden de trabajo para llegar a una web funcional y autogestionable. **No implementar los RF en el orden en que están numerados**: primero las capacidades que permiten a la ONG cargar y cambiar datos, luego el contenido, y al final las integraciones externas.

> Progreso 2026-11-25: storage de imágenes listo (F0 parcial) y RF-002 listo en backend (F1 parcial). `site_settings` y el resto de F1 siguen pendientes; no dar F0/F1 por cerradas.
> Progreso 2026-11-25 (develop): autenticación por sesiones con cookie HttpOnly lista en backend; ya no hay JWT ni refresh token.
> Progreso 2026-11-27: implementado el backend de RF-006 (banners) con `BANNER_IMAGE_RULE`, posición automática y baja física; siguen pendientes la rotación/UI del carrusel.
> Progreso 2026-11-30: implementados los backends de RF-001 (noticias: CRUD, preview y sanitización), RF-003 (ejes y talleres), RF-004 (PDF adjunto de talleres) y RF-005 (sponsors); siguen pendientes las vistas públicas y de panel.
> Progreso 2026-11-30 (frontend): landing pública con navbar, carrusel de banners (máx. 3, rotación automática/manual) y últimas 3 noticias; faltan las demás vistas públicas y el panel.
> Progreso 2026-12-02: landing pública completa con ejes/talleres, detalle `/ejes/[id]`, equipo, contacto corporativo y footer; suite frontend Vitest/RTL (19 tests) + Playwright (5 E2E) en verde. Backend de contacto (RF-014/RF-015) implementado en `develop`; falta el formulario público de voluntariado.
> Progreso 2026-12-03 (frontend): login minimalista y shell de `/admin` con guard por `GET /auth/me`, sidebar inicial con logout y tests unitarios/E2E. El sidebar ya distingue roles: “Configuración” (inerte) solo se muestra para admin, y “Noticias”, “Ejes de Acción” y “Miembros del Equipo” quedan como botones inertes. El logout usa recarga completa para limpiar el estado que Cache Components preserva entre rutas. F2 sigue abierta: faltan módulos de contenido, usuarios y el resto de la navegación por rol.
> Progreso 2026-12-04 (frontend): agregada `/admin/cuenta` con el cambio de contraseña propia (`PATCH /auth/me/password`) desde el link “Cuenta” del sidebar, disponible para admin y editor. Incluye tests unitarios y E2E.
> Progreso 2026-12-03 (frontend): panel de banners en `/admin/banners` para admin y editor: alta con validación/vista previa, reordenamiento por drag & drop o flechas con “Guardar orden” y baja con confirmación. `/admin` redirige a `/admin/banners` para no mostrar una página en blanco. Suite frontend en 43 tests unitarios y 13 E2E. F2 sigue abierta pero el primer módulo de contenido ya está integrado.
> Progreso 2026-12-04 (frontend): panel de noticias en `/admin/noticias` con listado paginado, alta/edición/baja, `RichTextEditor` y previews en vivo de landing y `/noticias`; el sidebar ya enlaza “Noticias”. Se extrajo `NewsCard` y la suite quedó en 83 tests unitarios y 15 E2E. F2 sigue abierta: faltan equipo, aliados, usuarios y settings.
> Progreso 2026-12-04 (frontend): panel de ejes y talleres en `/admin/ejes`: alta alternada eje/taller (selector de eje, PDF opcional y párrafo), edición/baja como noticias y reordenamiento de ejes y talleres con flechas y “Guardar orden”; el sidebar enlaza “Ejes de Acción”. La suite quedó en 111 tests unitarios y 16 E2E.
> Progreso 2026-12-04 (frontend): panel de equipo en `/admin/equipo` (estilo banners): alta/edición arriba con imagen y fila horizontal de miembros abajo con selección, drag & drop + flechas, “Guardar orden”, “Editar seleccionado” y “Eliminar seleccionado”; el sidebar enlaza “Miembros del Equipo”. La bio no se edita (su columna se eliminará del backend). La suite quedó en 125 tests unitarios y 17 E2E. F2 sigue abierta: faltan aliados, usuarios y settings.

## 1. Principios de ordenación

1. **Autogestión primero:** si la ONG no puede cambiar textos, imágenes, datos bancarios o teléfono sin tocar código, el proyecto no cumple su objetivo.
2. **Backend antes que frontend por módulo:** endpoint + tests + Swagger primero; UI después.
3. **Una fase cerrada antes de la siguiente:** cada fase termina con lint, tests y build en verde y con la documentación actualizada.
4. **Nada de supuestos silenciosos:** las decisiones abiertas de `arquitectura.md` se resuelven con el equipo antes de codear sobre ellas.
5. **Cada RF se cierra con criterios verificables**, no con "parece que funciona".

## 2. Mapa de fases

```mermaid
flowchart LR
    F0[F0: bases de autogestión\nsettings + storage] --> F1[F1: contenido\nnoticias/equipo/talleres/aliados/banners]
    F1 --> F2[F2: panel admin/editor\nverificación de roles]
    F0 --> F3[F3: donaciones]
    F1 --> F3
    F2 --> F3
    F3 --> F4[F4: contacto y WhatsApp]
    F0 --> F4
    F3 --> F5[F5: cierre y entrega]
    F4 --> F5
```

| Fase | Nombre | RF principales | Entregable mínimo |
|---|---|---|---|
| F0 | Bases de autogestión | RF-007, parte de RF-009/012/013 | `site_settings` + service de archivos + validaciones |
| F1 | Contenido público y su gestión | RF-001…RF-006 | CRUDs con policies, migraciones y vistas públicas |
| F2 | Panel y verificación de roles | RF-009, RF-010 | Panel protegido con navbar por rol y cambio de clave |
| F3 | Donaciones | RF-008, RF-011, RF-012 | Preferencia de Mercado Pago y medios alternativos editables |
| F4 | Contacto y WhatsApp | RF-013, RF-014, RF-015 | Formularios con correo real y widget configurables |
| F5 | Cierre | NFR + entrega | Requirements no funcionales, manual, runbook y verificación final |

## 3. Fase 0 — Bases de autogestión

**Por qué va primero:** RF-004, RF-007, RF-011, RF-012 y RF-013 dependen de poder guardar archivos y datos configurables. RF-014/RF-015 ya tienen backend con variables de entorno, pero los correos editables desde panel quedan para F2/settings.

Tareas:

1. ✅ Usar Cloudinary (decisión cerrada) y crear el service abstraído `upload/delete/getUrl` con un adaptador que encapsule su SDK, validación MIME, tamaño y nombre sanitizado (`415`/`400`). Hecho: `src/storage/`, dependencias y variables de entorno.
2. ⏳ Definir la tabla de reglas de imágenes por módulo (banner, noticia, equipo, sponsor, taller) y usarla en servidor y formularios (RF-007). Hecho en servidor: `TEAM_IMAGE_RULE`, `SPONSOR_IMAGE_RULE`, `BANNER_IMAGE_RULE`, `NEWS_IMAGE_RULE`, `WORKSHOP_IMAGE_RULE`, `FOCUS_AREA_IMAGE_RULE` y `PDF_RULE`. En frontend ya se muestran y validan formato/tamaño en banners y noticias; faltan los formularios de equipo, ejes, talleres y sponsors (aún sin panel).
3. Crear `site_settings` con `GET`/`PATCH` protegidos por `AdminPolicy.manageSiteSettings`: email de contacto, WhatsApp, datos bancarios, URLs externas. Los secretos de pago se mantienen fuera de la BD o se cifran (decisión abierta).
4. Agregar los campos de settings al schema Zod y a Swagger; tests e2e de `403` para editores.
5. Migración + registro en `app.module.ts` + seed de valores por defecto si aplica (sin sobrescribir cambios de la ONG).

**Cierre de fase:** un admin puede cambiar teléfono/datos bancarios; un editor no puede; una imagen y un PDF se suben y se rechazan con el código correcto. Documentación actualizada.

## 4. Fase 1 — Contenido público y su gestión

Orden dentro de la fase (dependencias): primero ejes/categorías, luego el resto.

| RF | Entidades / artefactos | Criterios a verificar (resumen) |
|---|---|---|
| RF-001 | `news` (enum `news_category`), CRUD + filtro + preview + sanitización | ✅ Backend listo: alta/edición con imagen multipart, autor de la sesión, `publishedAt` automático, `POST /news/preview`, listado paginado con `?category=`/`?search=`, HTML sanitizado con `sanitize-html`, baja con purga de imagen, tests unitarios y e2e. ✅ Landing lista: últimas 3 noticias con imagen, categoría, fecha y excerpt. ✅ Listado público `/noticias` con filtros y paginación. ✅ Panel `/admin/noticias` con listado, alta/edición/baja, editor con formato básico y previews. Pendiente: detalle público de noticia. |
| RF-002 | `team_members` | ✅ Backend listo: alta con nombre/rol/foto en multipart, baja física que elimina fila e imagen (`502` si falla Cloudinary), códigos `201/200/204/400/415/502`, tests unitarios y e2e. ✅ Landing lista: grilla con ≤4 integrantes y carrusel con >4, estados de carga/error/vacío. ✅ Panel listo en `/admin/equipo`: alta/edición/baja y reordenamiento (drag & drop + flechas) estilo banners. La bio no se edita desde el frontend. |
| RF-003 | `focus_areas`, `workshops` | ✅ Backend listo: eje obligatorio (`400` si no existe), agrupación pública por eje, `409` al borrar un eje con talleres, CRUD con permisos y tests. ✅ Landing lista: grilla de ejes y detalle `/ejes/[id]` con talleres y scroll por hash. ✅ Panel listo en `/admin/ejes`: alta alternada eje/taller, edición/baja y reordenamiento con flechas + “Guardar orden”. Pendiente: decisión sobre columna `status`/historial. |
| RF-004 | `workshops.pdf_key` (sin tabla `attachments`) | ✅ Backend listo: PDF opcional en el multipart del taller (`PDF_RULE`, `≤10 MiB`, `raw`), reemplazo y `DELETE /workshops/:id/pdf`. ✅ Landing lista: botón “Descargar PDF” y `pdfName` en el detalle. Pendiente: panel de carga/edición. |
| RF-005 | `sponsors` | ✅ Backend listo: nombre + logo obligatorios, categoría y link opcional, filtro público `?category=`, baja física con purga de imagen, tests unitarios y e2e. Pendiente: UI y confirmación de baja. |
| RF-006 | `banners` | ✅ Backend listo: alta con imagen en `/banners`, `position = max + 1`, PATCH de posición/imagen con campo vacío ignorado, baja física que purga Cloudinary antes de borrar la fila (`502` si falla) y reordenamiento posterior que decrementa en 1 las posiciones mayores, listado público ordenado, tests unitarios y e2e. Decisión cerrada: sin `active` ni reorden en lote. ✅ Landing lista: carrusel con rotación automática (6 s) y manual, layout adaptable a 3/2/1 banners y CTA. ✅ Panel listo en `/admin/banners`: alta de una imagen por vez, vista previa, reorden por drag & drop o flechas con “Guardar orden” (PATCH secuenciales) y baja con confirmación. |

> La landing ya consume banners, noticias, ejes/talleres, equipo y contacto reales, y tiene tests unitarios/E2E. **F1 no está cerrada**: faltan el detalle público de noticias, aliados y voluntariado, y el resto del panel de F2.

Para cada módulo: entidad → esquema → service → controller con `@Can(ContentPolicy, 'manage')` → decorador Swagger → tests → migración → vista pública → vista de panel (si ya existe F2; si no, dejar el endpoint listo y la UI para F2).

**Cierre de fase:** todas las secciones informativas se pueden cargar desde la API y se ven en el sitio; los editores pueden gestionarlas y los visitantes solo leer.

## 5. Fase 2 — Panel y verificación de roles

El backend ya tiene `ContentPolicy` y `AdminPolicy`; aquí se valida el comportamiento completo de RF-009 y RF-010 de punta a punta.

Tareas:

1. ⏳ Usar la sesión por cookie HttpOnly ya implementada: `POST /auth/login` con `credentials: "include"`, `GET /auth/me` al cargar el panel y `POST /auth/logout` al salir. No guardar tokens ni implementar refresh. Hecho: login, guard con `/auth/login` + `/auth/me` y logout desde el sidebar.
2. ⏳ Layout de `/admin` con navegación por rol: `GET /auth/me` decide qué menú se muestra. Editor **no ve** usuarios ni configuración; si navega directo a esas rutas, ve un estado de "sin acceso" y la API responde `403`. Hecho: shell con guard y sidebar (“Volver” funcional, “Banners” a `/admin/banners`, “Noticias” a `/admin/noticias`, “Ejes de Acción” a `/admin/ejes`, “Miembros del Equipo” a `/admin/equipo`, “Cuenta” a `/admin/cuenta` y “Configuración” inerte solo para admin); falta completar la navegación por rol.
3. ✅ Pantalla de cambio de contraseña propia (`PATCH /auth/me/password`). Hecho: `/admin/cuenta` con link “Cuenta” en el sidebar para admin y editor, validación local, feedback de éxito/error y tests unitarios y E2E.
4. Pantalla de gestión de editores (CRUD de `/users`, solo admin).
5. Integrar los formularios de contenido de F1: imágenes con texto de dimensiones, confirmación de borrado, preview de noticias y reordenamiento de banners. Hecho: panel de banners con alta, reordenamiento y baja; panel de noticias con alta/edición/baja, editor y previews; panel de ejes/talleres con alta alternada, edición/baja, imagen, PDF y reordenamiento; panel de equipo con alta/edición/baja y reordenamiento. Faltan aliados.
6. Tests e2e de acceso por rol y tests de UI reutilizando Vitest/RTL + Playwright, que ya están configurados en `frontend/`; extender la suite al panel.

**Cierre de fase:** un editor puede gestionar contenido y cambiar su clave; un admin además gestiona editores y configuración; ninguno puede hacer lo del otro.

## 6. Fase 3 — Donaciones

| RF | Tareas | Criterios clave |
|---|---|---|
| RF-008 | Página pública de donaciones sin login; monto positivo | Acceso sin sesión, `201` al registrar |
| RF-011 | Servicio Mercado Pago: preferencia con credenciales vigentes, `init_point`, URLs de retorno | `400` si monto ≤ 0; `502` si falla API/credenciales; no guardar datos de tarjeta |
| RF-012 | Datos bancarios y enlaces desde `site_settings`, botón copiar, `target="_blank"` con `rel` seguro | Edición sin tocar código; todos los datos visibles y legibles |

Orden sugerido: primero el servicio de pago y su test con proveedor simulado, después el registro de donación y por último la UI. Definir cómo se acredita/confirma el pago (webhook vs consulta de estado) antes de implementar; si se usa webhook, revisar los paquetes de primera parte de Nest indicados en `backend/AGENTS.md`.

**Cierre de fase:** un visitante puede donar por Mercado Pago y ver el estado al volver; la ONG puede cambiar alias/CBU y enlaces desde el panel.

## 7. Fase 4 — Contacto y WhatsApp

| RF | Tareas | Criterios clave |
|---|---|---|
| RF-014 | Formulario empresarial + servicio de correo | Backend ✅, UI parcial: `POST /api/contact/corporate` y formulario `ContactSection` listos; email/asunto/cuerpo obligatorios, `Reply-To`, `200`/`400`/`502`, confirmación y limpieza del form. Pendiente: panel/settings de correos y verificación con SMTP real. |
| RF-015 | Formulario de voluntariado | Backend ✅, UI pendiente: `POST /api/contact/volunteer` con asunto exacto "Postulante a Voluntariado", correo del postulante en `Reply-To`, `200`/`400`/`502`. Falta el formulario público. |
| RF-013 | Widget flotante con número desde `site_settings` | `fixed`, `wa.me` con código de país, nueva pestaña con `rel`, oculto en `/admin` |

El backend de correo ya usa `MAIL_SENDER` con un adaptador de `@nestjs-modules/mailer`; `MAIL_TRANSPORT=file` escribe en `backend/var/mail` y `smtp` usa `SMTP_URL`. No guardar credenciales SMTP en el frontend ni en `site_settings` sin cifrar. Falta definir el panel de settings para `CONTACT_CORPORATE_EMAIL`/`CONTACT_VOLUNTEER_EMAIL`.

**Cierre de fase:** los correos llegan a la casilla de la ONG con el `Reply-To` correcto, el formulario de voluntariado está publicado y el widget usa el número configurable.

## 8. Fase 5 — Cierre y entrega

1. Completar la sección de **Requerimientos No Funcionales** de `agents/requerimientos.md` (hoy vacía) y revisar la inconsistencia de estados/criterios.
2. Definir y documentar objetivos no funcionales verificables: rendimiento de inicio/carrusel, accesibilidad, compatibilidad mobile, backups, seguridad de secretos, manejo de errores y tiempo de respuesta.
3. Redactar el **manual de usuario para la ONG** y el **runbook de despliegue/operación** (fuera del alcance actual de documentación, pero necesarios para la autogestión).
4. Ejecutar verificación final: `lint`, `test`, `test:e2e` y build de backend y frontend; revisión manual de flujos públicos y de panel con ambos roles.
5. Actualizar `estado-actual.md`, `api.md` y este plan con el resultado final.

## 9. Cómo cerrar cada RF (checklist rápido)

- [ ] Criterios de aceptación del RF verificados uno por uno (no asumir por los `[x]` del documento original).
- [ ] Códigos HTTP de `convenciones.md` respetados.
- [ ] Migración registrada si hay cambio de esquema.
- [ ] `@Public()` o `@Can(...)` en cada ruta.
- [ ] Swagger en español y tests unitarios/e2e de backend.
- [ ] Frontend usando el endpoint real (no datos mockados en la entrega final), con unitarios/E2E y estados de carga/error/vacío.
- [ ] `estado-actual.md`, `api.md` y, si cambió UI/tests, `arquitectura.md`, `convenciones.md` y este plan actualizados en el mismo commit.

## 10. Riesgos que pueden frenar una fase

| Riesgo | Fase afectada | Mitigación |
|---|---|---|
| Categorías de noticias | F1 | Cerradas como enum `news_category` (`Institucional`, `Actividades`, `Voluntariado`, `Proyectos`, `General`). Si la ONG pide más, migrar a tabla `categories`. |
| Estado/historial de talleres sin definir | F1/F2 | Hoy `workshops` no tiene `status` y `DELETE` borra la fila; definir con la ONG si se agrega baja lógica antes de la UI. |
| Credenciales o cuenta de Cloudinary sin configurar | F0/F1 | Service abstraído con adaptador; credenciales solo en variables de entorno. |
| Credenciales de pago sin definir | F3 | Implementar con variables de entorno y dejar `site_settings` para datos no secretos. |
| Sin entorno de producción | F5 | Definir hosting/dominio antes de F3 para que las URLs de retorno sean correctas. |
| Cuenta SMTP o WhatsApp institucional sin acceso | F4 | Solicitar credenciales/número con anticipación; no usar datos personales de desarrolladores. |
| Conflicto de puertos `3000` | Todas | `PORT=3001` en backend durante el desarrollo local. |
