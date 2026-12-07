import { expect, test } from "@playwright/test";
import { mockApi, mockAuthApi } from "../fixtures/api";

test("permite crear, editar, ordenar y eliminar miembros del equipo", async ({
  page,
}) => {
  await mockApi(page);
  await mockAuthApi(page, { authenticated: true });

  await page.goto("/admin");
  await page.getByRole("link", { name: "Miembros del Equipo" }).click();

  await expect(page).toHaveURL(/\/admin\/equipo$/);
  await expect(
    page.getByRole("heading", { level: 1, name: "Miembros del Equipo" }),
  ).toBeVisible();

  await page.getByLabel("Nombre", { exact: true }).fill("Juan Pérez");
  await page.getByLabel("Rol o cargo", { exact: true }).fill("Voluntario");
  await page.getByLabel("Imagen del miembro", { exact: true }).setInputFiles({
    name: "juan.png",
    mimeType: "image/png",
    buffer: Buffer.from("imagen"),
  });
  await page.getByRole("button", { name: "Agregar miembro" }).click();

  await expect(page.getByText("Miembro agregado correctamente.")).toBeVisible();
  await expect(page.getByText("Juan Pérez", { exact: true })).toBeVisible();

  await page
    .getByRole("button", { name: "Seleccionar miembro 2" })
    .click();
  await page.getByRole("button", { name: "Editar seleccionado" }).click();

  await expect(
    page.getByRole("heading", { name: "Editar miembro" }),
  ).toBeVisible();
  await expect(page.getByLabel("Nombre", { exact: true })).toHaveValue(
    "Juan Pérez",
  );

  await page.getByLabel("Nombre", { exact: true }).fill("Juan Pérez II");
  await page.getByRole("button", { name: "Guardar cambios" }).click();

  await expect(
    page.getByText("Miembro actualizado correctamente."),
  ).toBeVisible();
  await expect(
    page.getByText("Juan Pérez II", { exact: true }),
  ).toBeVisible();

  await page
    .getByRole("button", { name: "Mover miembro 2 a la izquierda" })
    .click();
  await page.getByRole("button", { name: "Guardar orden" }).click();

  await expect(page.getByText("Orden guardado correctamente.")).toBeVisible();

  await page
    .getByRole("button", { name: "Seleccionar miembro 1" })
    .click();
  await page.getByRole("button", { name: "Eliminar seleccionado" }).click();
  await page.getByRole("button", { name: "Sí, eliminar" }).click();

  await expect(
    page.getByText("Miembro eliminado correctamente."),
  ).toBeVisible();
  await expect(page.getByText("Juan Pérez II", { exact: true })).toHaveCount(0);
});
