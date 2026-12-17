import { expect, test } from "@playwright/test";
import { mockApi, mockAuthApi } from "../fixtures/api";

test("permite iniciar sesión y navegar por el panel", async ({ page }) => {
  await mockApi(page);
  await mockAuthApi(page);
  await page.goto("/login");

  await expect(page).toHaveURL(/\/login$/);
  await expect(
    page.getByRole("heading", { level: 1, name: "Administración" }),
  ).toBeVisible();
  await expect(
    page.getByRole("navigation", { name: "Navegación principal" }),
  ).toHaveCount(0);

  const loginForm = page
    .locator("form")
    .filter({ has: page.locator("#login-email") });
  await page.locator("#login-email").fill("admin@example.com");
  await page.locator("#login-password").fill("secreto");
  await loginForm.getByRole("button", { name: "Ingresar" }).click();

  await expect(page).toHaveURL(/\/admin\/banners$/);
  await expect(
    page.getByRole("link", { name: /Volver a la página/ }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Banners" }),
  ).toHaveAttribute("href", "/admin/banners");
  await expect(
    page.getByRole("link", { name: "Noticias" }),
  ).toHaveAttribute("href", "/admin/noticias");
  await expect(
    page.getByRole("link", { name: "Ejes de Acción" }),
  ).toHaveAttribute("href", "/admin/ejes");
  await expect(
    page.getByRole("link", { name: "Quiénes somos" }),
  ).toHaveAttribute("href", "/admin/quienes-somos");
  await expect(
    page.getByRole("link", { name: "Miembros del Equipo" }),
  ).toHaveAttribute("href", "/admin/equipo");
  await expect(
    page.getByRole("link", { name: "Marcas y Patrocinadores" }),
  ).toHaveAttribute("href", "/admin/marcas");
  await expect(
    page.getByRole("link", { name: "Configuración" }),
  ).toHaveAttribute("href", "/admin/configuracion");
  await expect(
    page.getByRole("navigation", { name: "Navegación principal" }),
  ).toHaveCount(0);

  await page.getByRole("link", { name: /Volver a la página/ }).click();

  await expect(page).toHaveURL(/\/$/);
  await expect(
    page.getByRole("heading", { name: "Programas que abren puertas." }),
  ).toBeVisible();
  await expect(
    page.getByRole("navigation", { name: "Navegación principal" }),
  ).toBeVisible();
  await expect(page.getByRole("contentinfo")).toBeVisible();
});

test("no muestra Configuración cuando la sesión es de editor", async ({
  page,
}) => {
  await mockApi(page);
  await mockAuthApi(page, {
    authenticated: true,
    user: {
      id: "editor-1",
      email: "editor@example.com",
      name: "Editor",
      role: "editor",
    },
  });
  await page.goto("/admin");

  await expect(page).toHaveURL(/\/admin\/banners$/);
  await expect(
    page.getByRole("link", { name: "Banners" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Quiénes somos" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Configuración" }),
  ).toHaveCount(0);
});

test("permite cerrar sesión desde el panel", async ({ page }) => {
  await mockApi(page);
  await mockAuthApi(page);
  await page.goto("/login");

  const loginForm = page
    .locator("form")
    .filter({ has: page.locator("#login-email") });
  await page.locator("#login-email").fill("admin@example.com");
  await page.locator("#login-password").fill("secreto");
  await loginForm.getByRole("button", { name: "Ingresar" }).click();

  await expect(page).toHaveURL(/\/admin\/banners$/);
  await page.getByRole("button", { name: "Cerrar sesión" }).click();

  await expect(page).toHaveURL(/\/login$/);
  await expect(
    page.getByRole("heading", { level: 1, name: "Administración" }),
  ).toBeVisible();
  await expect(
    page.getByRole("navigation", { name: "Navegación principal" }),
  ).toHaveCount(0);
});

test("vuelve a mostrar Cerrar sesión al iniciar sesión después de salir", async ({
  page,
}) => {
  await mockApi(page);
  await mockAuthApi(page);
  await page.goto("/login");

  const loginForm = page
    .locator("form")
    .filter({ has: page.locator("#login-email") });

  await page.locator("#login-email").fill("admin@example.com");
  await page.locator("#login-password").fill("secreto");
  await loginForm.getByRole("button", { name: "Ingresar" }).click();

  await expect(page).toHaveURL(/\/admin\/banners$/);
  await page.getByRole("button", { name: "Cerrar sesión" }).click();
  await page.waitForURL(/\/login$/);
  await page.waitForLoadState("load");
  await expect(
    page.getByRole("heading", { level: 1, name: "Administración" }),
  ).toBeVisible();

  await page.locator("#login-email").fill("admin@example.com");
  await page.locator("#login-password").fill("secreto");
  await loginForm.getByRole("button", { name: "Ingresar" }).click();

  await expect(page).toHaveURL(/\/admin\/banners$/);
  await expect(
    page.getByRole("button", { name: "Cerrar sesión" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Cerrando sesión..." }),
  ).toHaveCount(0);
});

test("permite cambiar la contraseña desde Cuenta", async ({ page }) => {
  await mockApi(page);
  await mockAuthApi(page);
  await page.goto("/login");

  const loginForm = page
    .locator("form")
    .filter({ has: page.locator("#login-email") });
  await page.locator("#login-email").fill("admin@example.com");
  await page.locator("#login-password").fill("secreto");
  await loginForm.getByRole("button", { name: "Ingresar" }).click();

  await expect(page).toHaveURL(/\/admin\/banners$/);
  await page.getByRole("link", { name: "Cuenta" }).click();

  await expect(page).toHaveURL(/\/admin\/cuenta$/);
  await page.getByLabel("Contraseña actual").fill("claveActual123");
  await page.getByLabel("Nueva contraseña", { exact: true }).fill("claveNueva123");
  await page.getByLabel("Repetir nueva contraseña").fill("claveNueva123");
  await page.getByRole("button", { name: "Guardar contraseña" }).click();

  await expect(page.getByRole("status")).toContainText(
    "Contraseña actualizada correctamente.",
  );
});

test("redirige al login cuando se intenta entrar sin sesión", async ({
  page,
}) => {
  await mockApi(page);
  await mockAuthApi(page);

  await page.goto("/admin");

  await expect(page).toHaveURL(/\/login$/);
});

test("muestra un error con credenciales inválidas", async ({ page }) => {
  await mockAuthApi(page, { loginStatus: 401 });
  await page.goto("/login");

  const loginForm = page
    .locator("form")
    .filter({ has: page.locator("#login-email") });
  await page.locator("#login-email").fill("admin@example.com");
  await page.locator("#login-password").fill("incorrecta");
  await loginForm.getByRole("button", { name: "Ingresar" }).click();

  await expect(loginForm.getByRole("alert")).toContainText(
    "Correo o contraseña incorrectos.",
  );
  await expect(page).toHaveURL(/\/login$/);
});
