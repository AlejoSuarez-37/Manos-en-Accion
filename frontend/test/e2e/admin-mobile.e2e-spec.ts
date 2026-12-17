import { expect, test } from "@playwright/test";
import { mockApi, mockAuthApi } from "../fixtures/api";

test.use({ viewport: { width: 390, height: 844 } });

test("muestra el menú mobile del panel sin desbordes", async ({ page }) => {
  await mockApi(page);
  await mockAuthApi(page, { authenticated: true });
  await page.goto("/admin/configuracion");

  const openMenu = page.getByRole("button", {
    name: "Abrir menú de administración",
  });
  const adminNav = page.getByLabel("Navegación de administración");

  await expect(openMenu).toBeVisible();
  await expect(adminNav).toBeHidden();

  await openMenu.click();

  await expect(adminNav).toBeVisible();
  await expect(
    adminNav.getByRole("link", { name: "Configuración" }),
  ).toBeVisible();

  await page
    .getByRole("button", { name: "Cerrar menú", exact: true })
    .click();

  await expect(adminNav).toBeHidden();

  const hasOverflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth >
      document.documentElement.clientWidth,
  );

  expect(hasOverflow).toBe(false);
});
