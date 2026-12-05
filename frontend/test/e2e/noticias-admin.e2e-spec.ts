import { expect, test } from "@playwright/test";
import { mockApi, mockAuthApi } from "../fixtures/api";

test("permite crear, editar y eliminar una noticia desde el panel", async ({
  page,
}) => {
  await mockApi(page);
  await mockAuthApi(page, { authenticated: true });

  await page.goto("/admin");
  await page.getByRole("link", { name: "Noticias" }).click();

  await expect(page).toHaveURL(/\/admin\/noticias$/);
  await expect(
    page.getByRole("heading", { level: 1, name: "Noticias" }),
  ).toBeVisible();

  await page
    .getByLabel("Título", { exact: true })
    .fill("Nueva noticia de prueba");
  await page
    .getByLabel("Subtítulo (opcional)", { exact: true })
    .fill("Un subtítulo para la noticia");
  await page
    .getByRole("textbox", { name: "Cuerpo de la noticia" })
    .fill("Contenido de la noticia");
  await page
    .getByLabel("Imagen de la noticia", { exact: true })
    .setInputFiles({
    name: "noticia.png",
    mimeType: "image/png",
    buffer: Buffer.from("imagen"),
  });

  await expect(page.getByText("Nueva noticia de prueba")).toHaveCount(2);

  await page.getByRole("button", { name: "Publicar noticia" }).click();

  await expect(page.getByRole("status")).toContainText(
    "Noticia creada correctamente.",
  );
  await expect(page.getByText("Nueva noticia de prueba")).toBeVisible();

  const createdRow = page
    .locator("li")
    .filter({ hasText: "Nueva noticia de prueba" });
  await createdRow.getByRole("button", { name: "Editar" }).click();

  await expect(
    page.getByRole("heading", { name: "Editar noticia" }),
  ).toBeVisible();
  await expect(
    page.getByLabel("Título", { exact: true }),
  ).toHaveValue("Nueva noticia de prueba");

  await page
    .getByLabel("Subtítulo (opcional)", { exact: true })
    .fill("Subtítulo corregido");
  await page.getByRole("button", { name: "Guardar cambios" }).click();

  await expect(page.getByRole("status")).toContainText(
    "Noticia actualizada correctamente.",
  );

  const updatedRow = page
    .locator("li")
    .filter({ hasText: "Nueva noticia de prueba" });
  await updatedRow.getByRole("button", { name: "Eliminar" }).click();
  await updatedRow.getByRole("button", { name: "Sí, eliminar" }).click();

  await expect(
    page.getByText("Noticia eliminada correctamente."),
  ).toBeVisible();
  await expect(page.getByText("Nueva noticia de prueba")).toHaveCount(0);
});
