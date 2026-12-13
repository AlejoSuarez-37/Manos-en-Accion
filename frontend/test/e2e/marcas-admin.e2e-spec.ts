import { expect, test } from "@playwright/test";
import { mockApi, mockAuthApi } from "../fixtures/api";

const logoBuffer = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAFgwJ/lK3Q6wAAAABJRU5ErkJggg==",
  "base64",
);

test("crea, edita y elimina marcas desde el panel dedicado", async ({
  page,
}) => {
  await mockApi(page);
  await mockAuthApi(page, { authenticated: true });
  await page.goto("/admin/banners");

  await page.getByRole("link", { name: "Marcas y Patrocinadores" }).click();

  await expect(page).toHaveURL(/\/admin\/marcas$/);
  await expect(
    page.getByRole("heading", { level: 1, name: "Marcas y patrocinadores" }),
  ).toBeVisible();

  await page.getByLabel("Nombre", { exact: true }).fill("Marca Nueva");
  await page
    .getByLabel("Categoría")
    .selectOption("friend_organizations");
  await page
    .getByLabel("Sitio web (opcional)")
    .fill("https://example.com/marca");
  await page.getByLabel("Logo de la marca").setInputFiles({
    name: "marca.png",
    mimeType: "image/png",
    buffer: logoBuffer,
  });

  await page.getByRole("button", { name: "Agregar marca" }).click();

  await expect(page.getByRole("status")).toContainText(
    "Marca agregada correctamente.",
  );
  await expect(
    page.getByRole("button", { name: "Seleccionar marca Marca Nueva" }),
  ).toBeVisible();
  await expect(page.getByLabel("Categoría")).toHaveValue(
    "friend_organizations",
  );

  await page
    .getByRole("button", { name: "Seleccionar marca Marca Nueva" })
    .click();
  await page
    .getByRole("button", { name: "Editar seleccionado" })
    .click();

  await page.getByLabel("Nombre", { exact: true }).fill("Marca Editada");
  await page.getByRole("button", { name: "Guardar cambios" }).click();

  await expect(page.getByRole("status")).toContainText(
    "Marca actualizada correctamente.",
  );
  await expect(
    page.getByRole("button", { name: "Seleccionar marca Marca Editada" }),
  ).toBeVisible();

  await page
    .getByRole("button", { name: "Seleccionar marca Marca Editada" })
    .click();
  await page
    .getByRole("button", { name: "Eliminar seleccionado" })
    .click();
  await page.getByRole("button", { name: "Sí, eliminar" }).click();

  await expect(page.getByRole("status")).toContainText(
    "Marca eliminada correctamente.",
  );
  await expect(
    page.getByRole("button", { name: "Seleccionar marca Marca Editada" }),
  ).toHaveCount(0);
});

test("el panel de banners ya no muestra el selector de marcas", async ({
  page,
}) => {
  await mockApi(page);
  await mockAuthApi(page, { authenticated: true });
  await page.goto("/admin/banners");

  await expect(
    page.getByRole("heading", { level: 1, name: "Banners" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Seleccionar banner 1" }),
  ).toBeVisible();
  await expect(page.getByRole("tab")).toHaveCount(0);
  await expect(
    page.getByRole("heading", { level: 1, name: "Marcas y patrocinadores" }),
  ).toHaveCount(0);
});
