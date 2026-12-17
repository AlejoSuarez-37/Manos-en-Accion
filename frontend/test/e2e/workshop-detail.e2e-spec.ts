import { expect, test } from "@playwright/test";
import { mockApi } from "../fixtures/api";

test("muestra el detalle del taller, su eje y los otros talleres", async ({
  page,
}) => {
  await mockApi(page);
  await page.goto("/talleres/huerta");

  await expect(
    page.getByRole("heading", { level: 1, name: "Taller de huerta" }),
  ).toBeVisible();
  await expect(
    page.getByText("Un espacio para aprender cultivo urbano."),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Volver a Educación" }),
  ).toHaveAttribute("href", "/ejes/area-1");

  const pdfLink = page.getByRole("link", { name: "Descargar PDF" });
  await expect(pdfLink).toHaveAttribute(
    "href",
    "https://example.com/huerta.pdf",
  );
  await expect(pdfLink).toHaveAttribute("target", "_blank");

  await expect(
    page.getByRole("heading", { name: "Más talleres de Educación" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Ver programa: Taller de arte" }),
  ).toHaveAttribute("href", "/talleres/arte");
  await expect(
    page.getByRole("link", { name: "Ver programa: Taller de huerta" }),
  ).toHaveCount(0);
});

test("resuelve el taller por slug", async ({ page }) => {
  await mockApi(page);
  await page.goto("/talleres/gastronomia-con-proposito");

  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Gastronomía con Propósito",
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Volver a Proyectos Productivos" }),
  ).toHaveAttribute("href", "/ejes/area-3");
});

test("muestra el taller aunque falle la carga del eje", async ({ page }) => {
  await mockApi(page, { focusAreaStatus: 404 });
  await page.goto("/talleres/huerta");

  await expect(
    page.getByRole("heading", { level: 1, name: "Taller de huerta" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Volver a ejes de acción" }),
  ).toHaveAttribute("href", "/#ejes-de-accion");
});

test("muestra no encontrado cuando el taller no existe", async ({ page }) => {
  await mockApi(page);
  await page.goto("/talleres/missing");

  await expect(
    page.getByRole("heading", { name: "No encontramos este taller." }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Volver a ejes de acción" }),
  ).toHaveAttribute("href", "/#ejes-de-accion");
});
