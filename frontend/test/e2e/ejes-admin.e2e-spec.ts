import { expect, test } from "@playwright/test";
import { mockApi, mockAuthApi } from "../fixtures/api";

test("permite crear, editar, ordenar y eliminar ejes y talleres", async ({
  page,
}) => {
  await mockApi(page);
  await mockAuthApi(page, { authenticated: true });

  await page.goto("/admin");
  await page.getByRole("link", { name: "Ejes de Acción" }).click();

  await expect(page).toHaveURL(/\/admin\/ejes$/);
  await expect(
    page.getByRole("heading", { level: 1, name: "Ejes de Acción" }),
  ).toBeVisible();

  const listSection = page.locator("section").filter({
    has: page.getByRole("heading", { name: "Ejes y programas publicados" }),
  });

  await page.getByLabel("Nombre", { exact: true }).fill("Salud");
  await page
    .getByLabel("Imagen del eje de acción", { exact: true })
    .setInputFiles({
      name: "salud.png",
      mimeType: "image/png",
      buffer: Buffer.from("imagen"),
    });
  await page.getByRole("button", { name: "Crear eje de acción" }).click();

  await expect(page.getByText("Eje de acción creado correctamente.")).toBeVisible();
  await expect(listSection.getByText("Salud", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Programa", exact: true }).click();
  await page.getByLabel("Título", { exact: true }).fill("Taller de nutrición");
  await page
    .getByLabel("Descripción", { exact: true })
    .fill("Encuentros de alimentación saludable.");
  await page
    .getByLabel("Imagen del programa", { exact: true })
    .setInputFiles({
      name: "taller.png",
      mimeType: "image/png",
      buffer: Buffer.from("imagen"),
    });
  await page.getByRole("button", { name: "Crear programa" }).click();

  await expect(page.getByText("Programa creado correctamente.")).toBeVisible();
  await expect(
    listSection.getByText("Taller de nutrición", { exact: true }),
  ).toBeVisible();

  const tallerRow = page
    .getByText("Taller de nutrición", { exact: true })
    .locator("xpath=ancestor::li[1]");
  await tallerRow.getByRole("button", { name: "Editar", exact: true }).click();

  await expect(
    page.getByRole("heading", { name: "Editar programa" }),
  ).toBeVisible();
  await expect(page.getByLabel("Título", { exact: true })).toHaveValue(
    "Taller de nutrición",
  );

  await page.getByLabel("Título", { exact: true }).fill("Taller de nutrición II");
  await page.getByRole("button", { name: "Guardar cambios" }).click();

  await expect(page.getByText("Programa actualizado correctamente.")).toBeVisible();
  await expect(
    listSection.getByText("Taller de nutrición II", { exact: true }),
  ).toBeVisible();

  await page
    .getByRole("button", { name: "Mover ejes: mover Educación a la derecha" })
    .click();
  await page.getByRole("button", { name: "Guardar orden" }).click();

  await expect(page.getByText("Orden guardado correctamente.")).toBeVisible();

  const updatedRow = page
    .getByText("Taller de nutrición II", { exact: true })
    .locator("xpath=ancestor::li[1]");
  await updatedRow
    .getByRole("button", { name: "Eliminar", exact: true })
    .click();
  await updatedRow.getByRole("button", { name: "Sí, eliminar" }).click();

  await expect(page.getByText("Programa eliminado correctamente.")).toBeVisible();
  await expect(
    listSection.getByText("Taller de nutrición II", { exact: true }),
  ).toHaveCount(0);
});
