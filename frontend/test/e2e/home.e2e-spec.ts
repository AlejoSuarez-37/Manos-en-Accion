import { expect, test } from "@playwright/test";
import { mockApi } from "../fixtures/api";

test("navega desde la home al detalle de un eje", async ({ page }) => {
  await mockApi(page);
  await page.goto("/");

  const nav = page.getByRole("navigation", {
    name: "Navegación principal",
  });

  await expect(nav.getByRole("link")).toHaveText([
    "¿Qué hacemos?",
    "Gastronomía con Propósito",
    "¿Quiénes Somos?",
    "¿Quiénes nos acompañan?",
    "¿Cómo Sumar tus Manos?",
  ]);
  await expect(
    nav.getByRole("link", { name: "¿Qué hacemos?" }),
  ).toHaveAttribute("href", "/#ejes-de-accion");
  await expect(
    nav.getByRole("link", { name: "Gastronomía con Propósito" }),
  ).toHaveAttribute("href", "/talleres/gastronomia-con-proposito");
  await expect(
    nav.getByRole("link", { name: "¿Quiénes Somos?" }),
  ).toHaveAttribute("href", "/#quienes-somos");
  await expect(
    nav.getByRole("link", { name: "¿Quiénes nos acompañan?" }),
  ).toHaveAttribute("href", "/#aliados");

  await expect(
    page.getByRole("heading", { name: "Programas que abren puertas." }),
  ).toBeVisible();

  const areaLink = page.getByRole("link", {
    name: "Eje de acción: Educación",
  });
  await expect(areaLink).toBeVisible();
  await areaLink.click();

  await expect(page).toHaveURL(/\/ejes\/area-1$/);
  await expect(
    page.getByRole("heading", { level: 1, name: "Educación" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { level: 2, name: "Taller de huerta" }),
  ).toBeVisible();
});
