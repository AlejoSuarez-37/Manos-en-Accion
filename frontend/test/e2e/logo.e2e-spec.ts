import { expect, test, type Locator, type Page } from "@playwright/test";
import { mockApi, mockAuthApi } from "../fixtures/api";

const logoBuffer = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAFgwJ/lK3Q6wAAAABJRU5ErkJggg==",
  "base64",
);

const logoFile = {
  name: "logo.png",
  mimeType: "image/png",
  buffer: logoBuffer,
};

function headerLogo(page: Page): Locator {
  return page.getByRole("banner").getByAltText("Manos en Acción");
}

function footerLogo(page: Page): Locator {
  return page.getByRole("contentinfo").getByAltText("Manos en Acción");
}

async function expectDefaultLogo(page: Page) {
  for (const logo of [headerLogo(page), footerLogo(page)]) {
    await expect(logo).toHaveAttribute("src", /logo\.jpg/);
  }
}

async function expectCustomLogo(page: Page, filename: string) {
  const pattern = new RegExp(filename.replace(".", "\\."));

  for (const logo of [headerLogo(page), footerLogo(page)]) {
    await expect(logo).toHaveAttribute("src", pattern);
  }
}

test("muestra el logo predeterminado en el encabezado y el pie", async ({
  page,
}) => {
  await mockApi(page);
  await page.goto("/");

  await expectDefaultLogo(page);
});

test("muestra el logo personalizado configurado en el sitio público", async ({
  page,
}) => {
  await mockApi(page, { siteLogo: "/globe.svg" });
  await page.goto("/");

  await expectCustomLogo(page, "globe.svg");
});

test("crea, reemplaza y elimina el logo y se refleja en el sitio", async ({
  page,
}) => {
  await mockApi(page);
  await mockAuthApi(page, { authenticated: true });
  await page.goto("/admin/logo");

  await expect(
    page.getByRole("heading", { level: 1, name: "Logo del sitio" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Logo predeterminado" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Eliminar logo" }),
  ).toHaveCount(0);

  await page.getByRole("button", { name: "Cargar logo" }).click();
  await expect(
    page.getByText("Seleccioná una imagen para el logo."),
  ).toBeVisible();

  await page.getByLabel("Archivo de imagen").setInputFiles({
    name: "logo.gif",
    mimeType: "image/gif",
    buffer: logoBuffer,
  });
  await expect(
    page.getByText("El logo debe ser JPG, PNG o WebP."),
  ).toBeVisible();

  await page.getByLabel("Archivo de imagen").setInputFiles(logoFile);
  await expect(
    page.getByRole("img", { name: "Vista previa del nuevo logo" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Cargar logo" }).click();

  await expect(page.getByRole("status")).toContainText(
    "Logo cargado correctamente.",
  );
  await expect(
    page.getByRole("heading", { name: "Logo actual" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Guardar nuevo logo" }),
  ).toBeVisible();

  await page.getByRole("link", { name: /Volver a la página/ }).click();
  await expect(page).toHaveURL(/\/$/);
  await expectCustomLogo(page, "file.svg");

  await page.goto("/admin/logo");
  await expect(
    page.getByRole("heading", { name: "Logo actual" }),
  ).toBeVisible();
  await page.getByLabel("Archivo de imagen").setInputFiles({
    ...logoFile,
    name: "logo-nuevo.png",
  });
  await page.getByRole("button", { name: "Guardar nuevo logo" }).click();

  await expect(page.getByRole("status")).toContainText(
    "Logo actualizado correctamente.",
  );

  await page.goto("/");
  await expectCustomLogo(page, "next.svg");

  await page.goto("/admin/logo");
  await page.getByRole("button", { name: "Eliminar logo" }).click();
  await expect(
    page.getByText(
      "¿Eliminar el logo personalizado? Se restaurará el logo predeterminado.",
    ),
  ).toBeVisible();
  await page.getByRole("button", { name: "Sí, eliminar" }).click();

  await expect(page.getByRole("status")).toContainText(
    "Logo eliminado correctamente. Se restauró el logo predeterminado.",
  );
  await expect(
    page.getByRole("heading", { name: "Logo predeterminado" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Eliminar logo" }),
  ).toHaveCount(0);

  await page.goto("/");
  await expectDefaultLogo(page);
});

test("permite a un editor acceder a la gestión del logo", async ({ page }) => {
  await mockApi(page);
  await mockAuthApi(page, {
    authenticated: true,
    user: {
      id: "editor-1",
      email: "editor@example.com",
      name: "Editor",
      role: "editor",
    },
  });
  await page.goto("/admin/logo");

  await expect(
    page.getByRole("heading", { level: 1, name: "Logo del sitio" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Logo del sitio" }),
  ).toHaveAttribute("href", "/admin/logo");
  await expect(
    page.getByRole("link", { name: "Configuración" }),
  ).toHaveCount(0);
});
