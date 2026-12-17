import { expect, test } from "@playwright/test";
import { mockApi } from "../fixtures/api";

test("navega desde la home al detalle de un eje", async ({ page }) => {
  await mockApi(page);
  await page.goto("/");

  const nav = page.getByRole("navigation", {
    name: "Navegación principal",
  });

  await expect(nav.getByRole("link")).toHaveText([
    "Ejes de acción",
    "¿Quiénes somos?",
    "Contacto",
    "Noticias",
    "Gastronomía con Propósito",
    "¿Quienes nos Ayudan?",
    "Cómo sumar tus manos",
  ]);
  await expect(
    nav.getByRole("link", { name: "Ejes de acción" }),
  ).toHaveAttribute("href", "/#ejes-de-accion");
  await expect(
    nav.getByRole("link", { name: "¿Quiénes somos?" }),
  ).toHaveAttribute("href", "/#quienes-somos");
  await expect(
    nav.getByRole("link", { name: "Contacto" }),
  ).toHaveAttribute("href", "/#contacto");
  await expect(
    nav.getByRole("link", { name: "Gastronomía con Propósito" }),
  ).toHaveAttribute("href", "/talleres/gastronomia-con-proposito");
  await expect(
    nav.getByRole("link", { name: "¿Quienes nos Ayudan?" }),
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
