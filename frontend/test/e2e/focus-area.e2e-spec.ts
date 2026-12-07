import { expect, test } from "@playwright/test";
import { mockApi } from "../fixtures/api";

test("muestra el detalle del eje y el PDF condicional", async ({ page }) => {
  await mockApi(page);
  await page.goto("/ejes/area-1");

  await expect(
    page.getByRole("heading", { level: 1, name: "Educación" }),
  ).toBeVisible();
  await expect(
    page.getByText("Acompañamos trayectorias educativas."),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { level: 2, name: "Taller de huerta" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { level: 2, name: "Taller de arte" }),
  ).toBeVisible();

  const pdfLink = page.getByRole("link", { name: "Descargar PDF" });
  await expect(pdfLink).toHaveCount(1);
  await expect(pdfLink).toHaveAttribute(
    "href",
    "https://example.com/huerta.pdf",
  );
  await expect(pdfLink).toHaveAttribute("target", "_blank");
  await expect(page.getByText("huerta.pdf")).toBeVisible();
  await expect(page.getByText("arte.pdf")).toHaveCount(0);
});

test("muestra no encontrado cuando el eje no existe", async ({ page }) => {
  await mockApi(page, { focusAreaStatus: 404 });
  await page.goto("/ejes/missing");

  await expect(
    page.getByRole("heading", {
      name: "No encontramos este eje de acción.",
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Volver a ejes de acción" }),
  ).toHaveAttribute("href", "/#ejes-de-accion");
});
