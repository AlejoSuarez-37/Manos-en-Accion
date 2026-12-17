import { expect, test } from "@playwright/test";
import { mockApi } from "../fixtures/api";

test("muestra el carrusel de marcas y permite navegar", async ({ page }) => {
  await mockApi(page);
  await page.goto("/");

  await expect(
    page.getByRole("heading", { name: "Nuestros Padrinos" }),
  ).toBeVisible();

  await expect(page.getByAltText("NORTE").first()).toBeVisible();
  await expect(page.getByAltText("RAÍZ").first()).toBeVisible();

  await expect(
    page.getByRole("link", { name: "NORTE (sitio externo)" }).first(),
  ).toHaveAttribute("href", "https://example.com/norte");

  const next = page.getByRole("button", {
    name: "Nuestros Padrinos: marcas siguientes",
  });

  for (let step = 0; step < 8; step += 1) {
    await next.click();
  }

  await expect(next).toBeVisible();
  await page
    .getByRole("button", { name: "Nuestros Padrinos: marcas anteriores" })
    .click();
});
