import { expect, test } from "@playwright/test";
import { mockApi } from "../fixtures/api";

test("muestra el detalle de la noticia y las relacionadas", async ({ page }) => {
  await mockApi(page);
  await page.goto("/noticias/news-1");

  await expect(
    page.getByRole("heading", { level: 1, name: "Nueva jornada solidaria" }),
  ).toBeVisible();
  await expect(page.getByText("Un encuentro para compartir.")).toBeVisible();
  await expect(page.getByText("Institucional").first()).toBeVisible();
  await expect(
    page.getByRole("heading", { level: 2, name: "Aprender haciendo" }),
  ).toBeVisible();

  await expect(
    page.getByRole("link", { name: "Volver a noticias" }),
  ).toHaveAttribute("href", "/noticias");

  await expect(
    page.getByRole("heading", { level: 2, name: "Más noticias" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", {
      name: "Ver noticia: Oficios como punto de partida",
    }),
  ).toHaveAttribute("href", "/noticias/news-2");
  await expect(
    page.getByRole("link", {
      name: "Ver noticia: Pequeñas acciones que nos acercan",
    }),
  ).toHaveAttribute("href", "/noticias/news-3");
});

test("muestra no encontrado cuando la noticia no existe", async ({ page }) => {
  await mockApi(page, { newsStatus: 404 });
  await page.goto("/noticias/missing");

  await expect(
    page.getByRole("heading", { name: "No encontramos esta noticia." }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Volver a noticias" }),
  ).toHaveAttribute("href", "/noticias");
});
