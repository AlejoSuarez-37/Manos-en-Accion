import { expect, test } from "@playwright/test";
import { mockApi, mockAuthApi } from "../fixtures/api";

test("permite administrar la configuración del sitio", async ({ page }) => {
  await mockApi(page);
  await mockAuthApi(page, { authenticated: true });
  await page.goto("/admin/configuracion");

  await expect(
    page.getByRole("heading", { level: 1, name: "Configuración" }),
  ).toBeVisible();
  await expect(
    page.getByLabel("Correo para consultas empresariales"),
  ).toHaveValue("info@example.com");
  await expect(page.getByLabel("Número de WhatsApp")).toHaveValue(
    "5491112345678",
  );
  await expect(page.getByLabel("Banco")).toHaveValue("Banco Galicia");
  await expect(
    page.getByRole("heading", { name: "Editores" }),
  ).toBeVisible();

  await page
    .getByLabel("Correo para consultas empresariales")
    .fill("alianzas@example.com");
  await page
    .getByLabel("Correo para consultas de voluntariado")
    .fill("sumate@example.com");
  await page
    .getByLabel("Correo para consultas sobre donaciones")
    .fill("donar@example.com");
  await page.getByRole("button", { name: "Guardar correos" }).click();

  await expect(
    page.getByText("Correos receptores actualizados correctamente."),
  ).toBeVisible();

  await page.getByLabel("Alias").fill("NUEVO.ALIAS");
  await page
    .getByRole("button", { name: "Guardar datos de donación" })
    .click();

  await expect(
    page.getByText(
      "Datos de transferencia y enlaces actualizados correctamente.",
    ),
  ).toBeVisible();
});

test("deniega la configuración a una sesión de editor", async ({ page }) => {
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
  await page.goto("/admin/configuracion");

  await expect(
    page.getByRole("heading", {
      name: "Sección exclusiva de administración",
    }),
  ).toBeVisible();
  await expect(
    page.getByLabel("Correo para consultas empresariales"),
  ).toHaveCount(0);
});
