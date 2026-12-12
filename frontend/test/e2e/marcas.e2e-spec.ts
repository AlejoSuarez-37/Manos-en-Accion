import { expect, test } from "@playwright/test";
import { mockApi } from "../fixtures/api";

test("muestra los carruseles de marcas y permite navegar", async ({ page }) => {
  await mockApi(page);
  await page.goto("/");

  await expect(
    page.getByRole("heading", { name: "Apoyo Corporativo" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "ONGs y Organismos Amigos" }),
  ).toBeVisible();

  await expect(page.getByAltText("NORTE").first()).toBeVisible();
  await expect(page.getByAltText("RAÍZ").first()).toBeVisible();

  await expect(
    page.getByRole("link", { name: "NORTE (sitio externo)" }).first(),
  ).toHaveAttribute("href", "https://example.com/norte");

  const nextCorporate = page.getByRole("button", {
    name: "Apoyo Corporativo: marcas siguientes",
  });

  for (let step = 0; step < 8; step += 1) {
    await nextCorporate.click();
  }

  await expect(nextCorporate).toBeVisible();
  await page
    .getByRole("button", { name: "ONGs y Organismos Amigos: marcas anteriores" })
    .click();
});
