import { expect, test } from "@playwright/test";
import { mockApi } from "../fixtures/api";

test.use({ viewport: { width: 390, height: 844 } });

test("abre el menú mobile y navega al taller destacado", async ({ page }) => {
  await mockApi(page);
  await page.goto("/");

  await page
    .getByRole("button", { name: "Abrir menú de navegación" })
    .click();

  const mobileNav = page.getByRole("navigation", {
    name: "Navegación móvil",
  });
  await expect(mobileNav).toBeVisible();
  await expect(mobileNav.getByRole("link")).toHaveText([
    "Ejes de acción",
    "¿Quiénes somos?",
    "Contacto",
    "Noticias",
    "Gastronomía con Propósito",
    "¿Quienes nos Ayudan?",
    "Cómo sumar tus manos",
  ]);

  await mobileNav
    .getByRole("link", { name: "Gastronomía con Propósito" })
    .click();

  await expect(page).toHaveURL(/\/talleres\/gastronomia-con-proposito$/);
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Gastronomía con Propósito",
    }),
  ).toBeVisible();
});

test("mantiene el header sin desbordes en mobile chico y desktop angosto", async ({
  page,
}) => {
  await mockApi(page);
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto("/");

  await expect(
    page.getByRole("button", { name: "Abrir menú de navegación" }),
  ).toBeVisible();

  const mobileOverflow = await page.locator("header").evaluate((element) => {
    return element.scrollWidth > element.clientWidth;
  });

  expect(mobileOverflow).toBe(false);

  await page.setViewportSize({ width: 1024, height: 768 });
  await expect(
    page.getByRole("button", { name: "Abrir menú de navegación" }),
  ).toBeVisible();

  const narrowOverflow = await page.locator("header").evaluate((element) => {
    return element.scrollWidth > element.clientWidth;
  });

  expect(narrowOverflow).toBe(false);

  await page.setViewportSize({ width: 1280, height: 768 });
  await expect(
    page.getByRole("navigation", { name: "Navegación principal" }),
  ).toBeVisible();

  const desktopOverflow = await page.locator("header").evaluate((element) => {
    return element.scrollWidth > element.clientWidth;
  });

  expect(desktopOverflow).toBe(false);
});
