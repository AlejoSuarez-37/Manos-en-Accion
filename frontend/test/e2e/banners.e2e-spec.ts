import { expect, test, type Page } from "@playwright/test";
import { mockApi, mockAuthApi } from "../fixtures/api";

async function loginAsAdmin(page: Page) {
  await page.goto("/login");

  await page.locator("#login-email").fill("admin@example.com");
  await page.locator("#login-password").fill("secreto");
  await page.getByRole("button", { name: "Ingresar" }).click();

  await expect(page).toHaveURL(/\/admin\/banners$/);
}

test("carga, reordena y elimina banners desde el panel", async ({ page }) => {
  await mockApi(page);
  await mockAuthApi(page);
  await loginAsAdmin(page);

  await page.getByRole("link", { name: "Banners" }).click();

  await expect(page).toHaveURL(/\/admin\/banners$/);
  await expect(
    page.getByRole("heading", { level: 1, name: "Banners" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Seleccionar banner 1" }),
  ).toBeVisible();

  await page.getByLabel("Archivo de imagen").setInputFiles({
    name: "banner.png",
    mimeType: "image/png",
    buffer: Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAFgwJ/lK3Q6wAAAABJRU5ErkJggg==",
      "base64",
    ),
  });
  await page.getByRole("button", { name: "Cargar banner" }).click();

  await expect(
    page.getByRole("button", { name: "Seleccionar banner 2" }),
  ).toBeVisible();

  await page
    .getByRole("button", { name: "Mover banner 2 a la izquierda" })
    .click();
  await page.getByRole("button", { name: "Guardar orden" }).click();

  await expect(page.getByRole("status")).toContainText(
    "Orden guardado correctamente.",
  );

  await page
    .getByRole("button", { name: "Seleccionar banner 1" })
    .click();
  await page
    .getByRole("button", { name: "Eliminar seleccionado" })
    .click();
  await page.getByRole("button", { name: "Sí, eliminar" }).click();

  await expect(page.getByRole("status")).toContainText(
    "Banner eliminado correctamente.",
  );
  await expect(
    page.getByRole("button", { name: /Seleccionar banner/ }),
  ).toHaveCount(1);
});

test("un editor también puede gestionar banners", async ({ page }) => {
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
  await page.goto("/admin/banners");

  await expect(
    page.getByRole("button", { name: "Seleccionar banner 1" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Cargar banner" }),
  ).toBeVisible();
});
